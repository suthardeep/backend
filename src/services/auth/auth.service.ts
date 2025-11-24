import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { AavakUser } from '../../database/core/entities/aavak-user.entity';
import { OtpVerification } from '../../database/auth/entities/otp-verification.entity';
import { SendOtpDto } from './dto/send-otp.dto';
import { VerifyOtpDto } from './dto/verify-otp.dto';
import { SsoClientService } from '../sso/sso-client.service';
import * as crypto from 'crypto';

@Injectable()
export class AuthService {
  private readonly currentPlatform: string;

  constructor(
    @InjectRepository(AavakUser)
    private aavakUserRepository: Repository<AavakUser>,

    @InjectRepository(OtpVerification)
    private otpRepository: Repository<OtpVerification>,

    private ssoClientService: SsoClientService,
    private configService: ConfigService,
  ) {
    this.currentPlatform =
      this.configService.get<string>('CURRENT_PLATFORM') || 'aavak-retail';
  }

  async sendOtp(dto: SendOtpDto) {
    try {
      // Check if user exists
      let user = await this.aavakUserRepository.findOne({
        where: { phone: dto.phone },
      });

      let isNewUser = false;

      // Send OTP via SSO service
      const otpResult = await this.ssoClientService.sendOtp(
        dto.phone,
        dto.deviceId,
      );

      // Create or update local user record for tracking
      if (!user) {
        const newUser = this.aavakUserRepository.create({
          phone: dto.phone,
          keycloakUserId: undefined, // Will be set after OTP verification
          platforms: [this.currentPlatform],
          phoneVerified: false,
          isActive: true,
          emailVerified: false,
          deviceId: dto.deviceId,
          fcmToken: dto.fcmToken,
          hashToken: undefined, // Will be set after OTP verification
        });
        user = await this.aavakUserRepository.save(newUser);
        isNewUser = true;
      } else {
        // Update device info if provided
        const shouldUpdate =
          (dto.deviceId && user.deviceId !== dto.deviceId) ||
          (dto.fcmToken && user.fcmToken !== dto.fcmToken);

        if (shouldUpdate) {
          if (dto.deviceId) user.deviceId = dto.deviceId;
          if (dto.fcmToken) user.fcmToken = dto.fcmToken;
          await this.aavakUserRepository.save(user);
        }
      }

      return {
        message: otpResult.message,
        phone: dto.phone,
        isNewUser,
        expiresIn: otpResult.expiresIn,
      };
    } catch (error) {
      throw new BadRequestException(
        'Failed to send OTP: ' +
          (error instanceof Error ? error.message : 'Unknown error'),
      );
    }
  }

  async verifyOtp(dto: VerifyOtpDto) {
    try {
      // Verify OTP via SSO service
      const ssoResult = await this.ssoClientService.verifyOtp(
        dto.phone,
        dto.otp,
        dto.deviceId,
        dto.fcmToken,
        dto.referralCode,
      );

      // Find or create local user record
      const user = await this.aavakUserRepository.findOne({
        where: { phone: dto.phone },
      });

      if (!user) {
        throw new BadRequestException('User not found');
      }

      // Generate local hashToken for backward compatibility
      const tempToken = crypto.randomBytes(32).toString('hex');
      const hashToken = crypto
        .createHash('sha256')
        .update(tempToken)
        .digest('hex');

      // Update user with SSO data
      const ssoUser = ssoResult.user as { id: string };
      user.keycloakUserId = ssoUser.id; // Store SSO user ID
      user.phoneVerified = true;
      user.deviceId = dto.deviceId;
      user.fcmToken = dto.fcmToken;
      user.hashToken =
        (ssoResult as { hashToken?: string }).hashToken || hashToken; // Use SSO hash token or generate local one

      // Add current platform if not exists
      if (!user.platforms.includes(this.currentPlatform)) {
        user.platforms.push(this.currentPlatform);
      }

      await this.aavakUserRepository.save(user);

      return {
        access_token: ssoResult.accessToken,
        refresh_token: ssoResult.refreshToken,
        token_type: 'Bearer',
        expires_in: 3600,
        user: {
          aavakUserId: user.keycloakUserId,
          phone: user.phone,
          email: user.email,
          fullName: user.fullName,
          platforms: user.platforms,
          phoneVerified: user.phoneVerified,
          emailVerified: user.emailVerified,
          isActive: user.isActive,
          deviceId: user.deviceId,
          fcmToken: user.fcmToken,
          hashToken: user.hashToken,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt,
        },
      };
    } catch (error) {
      throw new BadRequestException(
        'OTP verification failed: ' +
          (error instanceof Error ? error.message : 'Unknown error'),
      );
    }
  }

  async refreshToken(
    refreshToken: string,
    deviceId?: string,
    fcmToken?: string,
  ) {
    try {
      const ssoResult = await this.ssoClientService.refreshToken(
        refreshToken,
        deviceId || 'default',
        fcmToken,
      );
      return {
        access_token: ssoResult.accessToken,
        refresh_token: ssoResult.refreshToken,
        token_type: 'Bearer',
        expires_in: 3600,
      };
    } catch (error) {
      throw new BadRequestException(
        'Token refresh failed: ' +
          (error instanceof Error ? error.message : 'Unknown error'),
      );
    }
  }

  async crossPlatformLogin(dto: {
    hashToken: string;
    sourceApp: string;
    targetApp: string;
    deviceId?: string;
  }) {
    try {
      console.log('Cross-platform login attempt:', {
        sourceApp: dto.sourceApp,
        targetApp: dto.targetApp,
        hashToken: dto.hashToken.substring(0, 10) + '...',
        deviceId: dto.deviceId,
      });

      // Use SSO service for cross-platform login
      const ssoResult = await this.ssoClientService.crossAppLogin(
        dto.sourceApp,
        dto.targetApp,
        dto.hashToken,
        dto.deviceId,
      );

      // Update local user record if exists
      const user = await this.aavakUserRepository.findOne({
        where: {
          hashToken: dto.hashToken,
        },
      });

      if (user) {
        // Add target platform to user's platforms if not exists
        if (!user.platforms.includes(dto.targetApp)) {
          user.platforms.push(dto.targetApp);
          await this.aavakUserRepository.save(user);
        }

        // Update hash token from SSO response
        if (ssoResult.hashToken) {
          user.hashToken = ssoResult.hashToken;
          await this.aavakUserRepository.save(user);
        }
      }

      return {
        access_token: ssoResult.accessToken,
        refresh_token: ssoResult.refreshToken,
        token_type: 'Bearer',
        expires_in: 3600,
        user: {
          id: ssoResult.user.id,
          phone: ssoResult.user.phone,
          platforms: ssoResult.user.platforms,
        },
        message: 'Cross-platform login successful',
      };
    } catch (error) {
      throw new BadRequestException(
        'Cross-platform login failed: ' +
          (error instanceof Error ? error.message : 'Unknown error'),
      );
    }
  }

  async validateSsoToken(
    token: string,
  ): Promise<{ keycloakUserId: string; phone: string }> {
    try {
      const tokenPayload = (await this.ssoClientService.validateToken(
        token,
      )) as { keycloakUserId: string };
      const user = await this.aavakUserRepository.findOne({
        where: { keycloakUserId: tokenPayload.keycloakUserId },
      });

      if (!user) {
        throw new BadRequestException('User not found');
      }

      return {
        keycloakUserId: user.keycloakUserId!,
        phone: user.phone,
      };
    } catch (error) {
      throw new BadRequestException(
        'Invalid token: ' +
          (error instanceof Error ? error.message : 'Unknown error'),
      );
    }
  }

  async getUserProfileFromSso(
    userId: string,
    authHeader: string,
  ): Promise<any> {
    try {
      const token = authHeader?.replace('Bearer ', '');
      if (!token) {
        throw new BadRequestException('No authentication token provided');
      }

      // Call aavak-sso profile endpoint
      const ssoProfile = await this.ssoClientService.getUserProfile(
        userId,
        token,
      );

      // Transform to match expected response structure
      const transformedProfile = {
        aavakUserId: ssoProfile.id,
        phone: ssoProfile.phone,
        email: null, // Not available in SSO profile
        fullName: null, // Not available in SSO profile
        platforms: ssoProfile.platforms?.map((p) => p.platform) || [],
        phoneVerified: true, // If user exists in SSO, phone is verified
        emailVerified: false, // Email verification not implemented
        isActive: true, // If user exists in SSO, they are active
        deviceId: ssoProfile.devices?.[0]?.deviceId || null,
        fcmToken: ssoProfile.devices?.[0]?.fcmToken || null,
        hashToken: ssoProfile.devices?.[0]?.hashToken || null,
        createdAt: ssoProfile.createdAt,
        updatedAt: ssoProfile.updatedAt,
      };

      return transformedProfile;
    } catch (error) {
      throw new BadRequestException(
        'Failed to get user profile: ' +
          (error instanceof Error ? error.message : 'Unknown error'),
      );
    }
  }
}
