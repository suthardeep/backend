import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { AavakUser } from '../../database/core/entities/aavak-user.entity';
import { OtpVerification } from '../../database/auth/entities/otp-verification.entity';
import { SendOtpDto } from './dto/send-otp.dto';
import { VerifyOtpDto } from './dto/verify-otp.dto';
import { KeycloakService } from './keycloak.service';
import * as crypto from 'crypto';

@Injectable()
export class AuthService {
  private readonly currentPlatform: string;

  constructor(
    @InjectRepository(AavakUser)
    private aavakUserRepository: Repository<AavakUser>,

    @InjectRepository(OtpVerification)
    private otpRepository: Repository<OtpVerification>,

    private keycloakService: KeycloakService,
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

      let keycloakUserId: string;
      let isNewUser = false;

      if (!user) {
        // Create new user in Keycloak
        keycloakUserId = await this.keycloakService.createUser({
          phone: dto.phone,
          platform: this.currentPlatform,
        });

        // Create user in our database
        user = await this.aavakUserRepository.save({
          phone: dto.phone,
          keycloakUserId,
          platforms: [this.currentPlatform],
          phoneVerified: false,
          deviceId: dto.deviceId,
          fcmToken: dto.fcmToken,
          hashToken: dto.deviceId
            ? `hash_${Date.now()}_${dto.deviceId}`
            : undefined, // Generate hash token
        });
        isNewUser = true;
      } else {
        keycloakUserId = user.keycloakUserId!;
        // Add current platform if not exists and update device info
        const shouldUpdate =
          !user.platforms.includes(this.currentPlatform) ||
          (dto.deviceId && user.deviceId !== dto.deviceId) ||
          (dto.fcmToken && user.fcmToken !== dto.fcmToken);

        if (shouldUpdate) {
          if (!user.platforms.includes(this.currentPlatform)) {
            user.platforms.push(this.currentPlatform);
          }
          if (dto.deviceId) {
            user.deviceId = dto.deviceId;
            user.hashToken = `hash_${Date.now()}_${dto.deviceId}`;
          }
          if (dto.fcmToken) {
            user.fcmToken = dto.fcmToken;
          }
          await this.aavakUserRepository.save(user);
        }
      }

      // Send OTP via Keycloak
      const otpResult = await this.keycloakService.sendOtp(
        dto.phone,
        this.currentPlatform,
      );

      // Store OTP in our database for verification
      const otp = Math.floor(100000 + Math.random() * 900000).toString();
      const expiresAt = new Date();
      expiresAt.setMinutes(expiresAt.getMinutes() + 5);

      await this.otpRepository.delete({ phone: dto.phone });
      await this.otpRepository.save({
        phone: dto.phone,
        otp,
        expiresAt,
      });

      return {
        message: 'OTP sent successfully',
        phone: dto.phone,
        isNewUser,
        expiresIn: otpResult.expiresIn,
      };
    } catch (error) {
      throw new BadRequestException('Failed to send OTP: ' + error.message);
    }
  }

  async verifyOtp(dto: VerifyOtpDto) {
    try {
      // Verify OTP from our database
      const otpRecord = await this.otpRepository.findOne({
        where: { phone: dto.phone, otp: dto.otp },
      });

      if (!otpRecord || otpRecord.expiresAt < new Date()) {
        throw new BadRequestException('Invalid or expired OTP');
      }

      // Find user
      const user = await this.aavakUserRepository.findOne({
        where: { phone: dto.phone },
      });

      if (!user) {
        throw new BadRequestException('User not found');
      }

      // Get JWT tokens from Keycloak
      const tokens = await this.keycloakService.verifyOtpAndGetTokens(
        dto.phone,
        dto.otp,
        user.keycloakUserId!,
      );

      // Generate hashToken for cross-platform SSO
      const tempToken = crypto.randomBytes(32).toString('hex');
      const hashToken = crypto
        .createHash('sha256')
        .update(tempToken)
        .digest('hex');

      // Update user with phone verified status, device tracking, and hashToken
      user.phoneVerified = true;
      user.deviceId = dto.deviceId;
      user.fcmToken = dto.fcmToken;
      user.hashToken = hashToken;
      await this.aavakUserRepository.save(user);

      // Cleanup OTP
      await this.otpRepository.delete({ phone: dto.phone });

      return {
        access_token: tokens.access_token,
        refresh_token: tokens.refresh_token,
        token_type: tokens.token_type,
        expires_in: tokens.expires_in,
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
        'OTP verification failed: ' + error.message,
      );
    }
  }

  async refreshToken(refreshToken: string) {
    try {
      const tokens = await this.keycloakService.refreshToken(refreshToken);
      return tokens;
    } catch (error) {
      throw new BadRequestException('Token refresh failed: ' + error.message);
    }
  }

  async crossPlatformLogin(dto: {
    hashToken: string;
    sourceApp: string;
    targetApp: string;
    deviceId?: string;
  }) {
    try {
      console.log('🔄 Cross-platform login attempt:', {
        sourceApp: dto.sourceApp,
        targetApp: dto.targetApp,
        hashToken: dto.hashToken.substring(0, 10) + '...',
        deviceId: dto.deviceId,
      });

      // Find user by hashToken only (deviceId is optional)
      const user = await this.aavakUserRepository.findOne({
        where: {
          hashToken: dto.hashToken,
        },
      });

      if (!user) {
        throw new BadRequestException('Invalid hash token');
      }

      // Add target platform to user's platforms if not exists
      if (!user.platforms.includes(dto.targetApp)) {
        user.platforms.push(dto.targetApp);
        await this.aavakUserRepository.save(user);
      }

      const tokens = await this.keycloakService.verifyOtpAndGetTokens(
        user.phone,
        'cross-platform', // Special identifier for cross-platform
        user.keycloakUserId!,
      );

      return {
        access_token: tokens.access_token,
        refresh_token: tokens.refresh_token,
        token_type: tokens.token_type,
        expires_in: tokens.expires_in,
        user: {
          id: user.id,
          phone: user.phone,
          platforms: user.platforms,
        },
        message: 'Cross-platform login successful',
      };
    } catch (error) {
      throw new BadRequestException(
        'Cross-platform login failed: ' + error.message,
      );
    }
  }

  async validateKeycloakToken(
    token: string,
  ): Promise<{ keycloakUserId: string; phone: string }> {
    try {
      const tokenPayload = await this.keycloakService.validateToken(token);
      const user = await this.aavakUserRepository.findOne({
        where: { keycloakUserId: tokenPayload.sub },
      });

      if (!user) {
        throw new BadRequestException('User not found');
      }

      return {
        keycloakUserId: user.keycloakUserId!,
        phone: user.phone,
      };
    } catch (error) {
      throw new BadRequestException('Invalid token: ' + error.message);
    }
  }
}
