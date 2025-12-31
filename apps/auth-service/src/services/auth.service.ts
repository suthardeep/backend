import {
  Injectable,
  HttpException,
  InternalServerErrorException,
  UnauthorizedException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { AavakUser } from '../../../../common/src/entities';
import { OtpVerification } from '../entities/otp-verification.entity';
import { LoginHistory } from '../entities/login-history.entity';
import { Customer } from '../../../customer-service/src/entities/customer.entity';
import { SendOtpDto } from '../dto/send-otp.dto';
import { VerifyOtpDto } from '../dto/verify-otp.dto';
import { SendOtpResponseDto } from '../dto/send-otp-response.dto';
import { VerifyOtpResponseDto } from '../dto/verify-otp-response.dto';
import { TokenResponseDto } from '../dto/token-response.dto';
import { AuthProfileResponseDto } from '../dto/auth-profile-response.dto';
import { CrossPlatformLoginResponseDto } from '../dto/cross-platform-login-response.dto';
import { SsoClientService } from '../../../../common/src/services/sso-client.service';
import * as crypto from 'crypto';

@Injectable()
export class AuthService {
  private readonly currentPlatform: string;

  constructor(
    @InjectRepository(AavakUser)
    private aavakUserRepository: Repository<AavakUser>,

    @InjectRepository(OtpVerification)
    private otpRepository: Repository<OtpVerification>,

    @InjectRepository(LoginHistory)
    private loginHistoryRepository: Repository<LoginHistory>,

    @InjectRepository(Customer)
    private customerRepository: Repository<Customer>,

    private ssoClientService: SsoClientService,
    private configService: ConfigService,
  ) {
    this.currentPlatform =
      this.configService.get<string>('CURRENT_PLATFORM') || 'aavak-retail';
  }

  async sendOtp(dto: SendOtpDto): Promise<SendOtpResponseDto> {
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

      if (!user) {
        const newUser = this.aavakUserRepository.create({
          phone: dto.phone,
          keycloakUserId: undefined,
          platforms: [this.currentPlatform],
          phoneVerified: false,
          isActive: true,
          emailVerified: false,
          deviceId: dto.deviceId,
          fcmToken: dto.fcmToken,
          hashToken: undefined,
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
      // If SSO service returns specific HTTP error (503, 429, etc.), preserve it
      if (error instanceof HttpException) {
        throw error;
      }

      throw new InternalServerErrorException(
        'Failed to send OTP: ' +
          (error instanceof Error ? error.message : 'Unknown error'),
      );
    }
  }

  async verifyOtp(dto: VerifyOtpDto): Promise<VerifyOtpResponseDto> {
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
        throw new NotFoundException('User not found');
      }

      // Generate local hashToken for backward compatibility
      const tempToken = crypto.randomBytes(32).toString('hex');
      const hashToken = crypto
        .createHash('sha256')
        .update(tempToken)
        .digest('hex');

      // Update user with SSO data
      const keycloakUserId = ssoResult.user.id;
      user.keycloakUserId = keycloakUserId; // Store SSO user ID
      user.phoneVerified = true;
      user.deviceId = dto.deviceId;
      user.fcmToken = dto.fcmToken;
      user.hashToken = ssoResult.hashToken || hashToken; // Use SSO hash token or generate local one

      // Add current platform if not exists
      if (!user.platforms.includes(this.currentPlatform)) {
        user.platforms.push(this.currentPlatform);
      }

      await this.aavakUserRepository.save(user);

      // Create or find customer record with keycloakUserId as ID
      let customer = await this.customerRepository.findOne({
        where: { id: keycloakUserId },
      });

      // If fullName provided in verifyOtp, create/update customer
      if (dto.fullName) {
        if (!customer) {
          customer = await this.customerRepository.save({
            id: keycloakUserId,
            fullName: dto.fullName,
            isCompleted: true,
          });
        } else if (!customer.fullName) {
          customer.fullName = dto.fullName;
          customer.isCompleted = true;
          await this.customerRepository.save(customer);
        }
      } else if (!customer) {
        // Create empty customer record if doesn't exist
        customer = await this.customerRepository.save({
          id: keycloakUserId,
          isCompleted: false,
        });
      }

      // Sync referral data from SSO
      if (ssoResult.user.referralCode) {
        customer.referralCode = ssoResult.user.referralCode;
      }
      if (ssoResult.user.referredByCode) {
        customer.referredByCode = ssoResult.user.referredByCode;
      }
      if (ssoResult.user.referralCount !== undefined) {
        customer.referralCount = ssoResult.user.referralCount || 0;
      }
      // Save customer with synced referral data
      customer = await this.customerRepository.save(customer);

      // Log login history
      try {
        await this.loginHistoryRepository.save({
          userId: keycloakUserId,
          deviceId: dto.deviceId,
          fcmToken: dto.fcmToken,
          status: 'success',
        });
      } catch (error) {
        // Log error but don't fail login
        console.error('Failed to log login history:', error);
      }

      // isCustomer = true only if customer has fullName AND phoneVerified is true
      const isCustomer = !!customer.fullName && user.phoneVerified;

      return {
        access_token: ssoResult.accessToken,
        refresh_token: ssoResult.refreshToken,
        token_type: 'Bearer',
        expires_in: 3600,
        user: {
          aavakUserId: user.keycloakUserId,
          phone: user.phone,
          email: user.email ?? null,
          fullName: customer.fullName ?? null,
          platforms: user.platforms,
          phoneVerified: user.phoneVerified,
          emailVerified: user.emailVerified,
          isActive: user.isActive,
          deviceId: user.deviceId ?? null,
          fcmToken: user.fcmToken ?? null,
          hashToken: user.hashToken ?? null,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt,
          referralCode: customer.referralCode ?? null,
          referredByCode: customer.referredByCode ?? null,
          referralCount: customer.referralCount ?? 0,
        },
        isCustomer,
      };
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new InternalServerErrorException(
        'OTP verification failed: ' +
          (error instanceof Error ? error.message : 'Unknown error'),
      );
    }
  }

  async refreshToken(
    refreshToken: string,
    deviceId?: string,
    fcmToken?: string,
  ): Promise<TokenResponseDto> {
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
      if (error instanceof HttpException) {
        throw error;
      }
      throw new UnauthorizedException( // Invalid refresh token = 401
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
  }): Promise<CrossPlatformLoginResponseDto> {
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
      if (error instanceof HttpException) {
        throw error;
      }
      throw new UnauthorizedException( // Invalid hash token = 401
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
        throw new NotFoundException('User not found');
      }

      return {
        keycloakUserId: user.keycloakUserId!,
        phone: user.phone,
      };
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new UnauthorizedException( // Invalid token = 401
        'Invalid token: ' +
          (error instanceof Error ? error.message : 'Unknown error'),
      );
    }
  }

  async getUserProfileFromSso(
    userId: string,
    authHeader: string,
  ): Promise<AuthProfileResponseDto> {
    try {
      const token = authHeader?.replace('Bearer ', '');
      if (!token) {
        throw new UnauthorizedException('No authentication token provided');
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
        referralCode: ssoProfile.referralCode || null,
        referredByCode: ssoProfile.referredByCode || null,
        referralCount: ssoProfile.referralCount || 0,
      };

      return transformedProfile;
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new InternalServerErrorException(
        'Failed to get user profile: ' +
          (error instanceof Error ? error.message : 'Unknown error'),
      );
    }
  }
}
