import { Injectable, BadRequestException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios, { AxiosError } from 'axios';

export interface SsoTokenResponse {
  accessToken: string;
  refreshToken: string;
  hashToken?: string;
  user: {
    id: string;
    phone: string;
    platforms: Array<{ platform: string; role: string }>;
  };
}

export interface SsoUserProfile {
  id: string;
  phone: string;
  platforms: Array<{ platform: string; role: string }>;
  devices: Array<{
    deviceId: string;
    fcmToken?: string;
    hashToken: string;
    lastSeen?: string;
  }>;
  createdAt: string;
  updatedAt: string;
}

@Injectable()
export class SsoClientService {
  private readonly logger = new Logger(SsoClientService.name);
  private readonly ssoBaseUrl: string;
  private readonly currentPlatform: string;

  constructor(private readonly configService: ConfigService) {
    this.ssoBaseUrl =
      this.configService.get<string>('AAVAK_SSO_BASE_URL') ||
      'http://localhost:3001';
    this.currentPlatform =
      this.configService.get<string>('CURRENT_PLATFORM') || 'aavak-retail';
  }

  async sendOtp(
    phone: string,
    deviceId?: string,
  ): Promise<{ message: string; expiresIn: number }> {
    try {
      const response = await axios.post(`${this.ssoBaseUrl}/auth/otp/send`, {
        phone,
        platform: this.currentPlatform,
        deviceId,
      });

      this.logger.log(`OTP sent to ${phone} via SSO service`);
      return response.data as { message: string; expiresIn: number };
    } catch (error) {
      const axiosError = error as AxiosError;
      this.logger.error(
        'Failed to send OTP via SSO:',
        axiosError.response?.data || axiosError.message,
      );
      throw new BadRequestException('Failed to send OTP');
    }
  }

  async verifyOtp(
    phone: string,
    otp: string,
    deviceId: string,
    fcmToken?: string,
    referralCode?: string,
  ): Promise<SsoTokenResponse> {
    try {
      const response = await axios.post(`${this.ssoBaseUrl}/auth/otp/verify`, {
        phone,
        otp,
        platform: this.currentPlatform,
        deviceId,
        fcmToken,
        referralCode,
      });

      this.logger.log(`OTP verified for ${phone} via SSO service`);
      return response.data as SsoTokenResponse;
    } catch (error) {
      const axiosError = error as AxiosError;
      this.logger.error(
        'Failed to verify OTP via SSO:',
        axiosError.response?.data || axiosError.message,
      );
      throw new BadRequestException(
        (axiosError.response?.data as { message?: string })?.message ||
          'Failed to verify OTP',
      );
    }
  }

  async refreshToken(
    refreshToken: string,
    deviceId: string,
    fcmToken?: string,
  ): Promise<SsoTokenResponse> {
    try {
      const response = await axios.post(`${this.ssoBaseUrl}/auth/refresh`, {
        refreshToken,
        deviceId,
        fcmToken,
      });

      this.logger.log(`Token refreshed via SSO service`);
      return response.data as SsoTokenResponse;
    } catch (error) {
      const axiosError = error as AxiosError;
      this.logger.error(
        'Failed to refresh token via SSO:',
        axiosError.response?.data || axiosError.message,
      );
      throw new BadRequestException('Failed to refresh token');
    }
  }

  async crossAppLogin(
    sourceApp: string,
    targetApp: string,
    hashToken: string,
    deviceId?: string,
  ): Promise<SsoTokenResponse> {
    try {
      const response = await axios.post(
        `${this.ssoBaseUrl}/auth/cross-app-login`,
        {
          sourceApp,
          targetApp,
          hashToken,
          deviceId,
        },
      );

      this.logger.log(
        `Cross-app login from ${sourceApp} to ${targetApp} via SSO service`,
      );
      return response.data as SsoTokenResponse;
    } catch (error) {
      const axiosError = error as AxiosError;
      this.logger.error(
        'Failed cross-app login via SSO:',
        axiosError.response?.data || axiosError.message,
      );
      throw new BadRequestException('Cross-app login failed');
    }
  }

  async getUserProfile(
    userId: string,
    accessToken: string,
  ): Promise<SsoUserProfile> {
    try {
      const response = await axios.get(`${this.ssoBaseUrl}/auth/profile`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      this.logger.log(`Retrieved user profile for ${userId} via SSO service`);
      return response.data as SsoUserProfile;
    } catch (error) {
      const axiosError = error as AxiosError;
      this.logger.error(
        'Failed to get user profile via SSO:',
        axiosError.response?.data || axiosError.message,
      );
      throw new BadRequestException('Failed to get user profile');
    }
  }

  async logoutUser(
    userId: string,
    accessToken: string,
  ): Promise<{ message: string }> {
    try {
      const response = await axios.post(
        `${this.ssoBaseUrl}/auth/logout`,
        {},
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        },
      );

      this.logger.log(`User ${userId} logged out via SSO service`);
      return response.data as { message: string };
    } catch (error) {
      const axiosError = error as AxiosError;
      this.logger.error(
        'Failed to logout user via SSO:',
        axiosError.response?.data || axiosError.message,
      );
      throw new BadRequestException('Failed to logout user');
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  validateToken(_token: string): any {
    // NOTE: This method should not be used. Use JwtAuthGuard instead.
    // This is here only for backward compatibility during refactoring.
    throw new BadRequestException(
      'Manual token validation is deprecated. Use @UseGuards(JwtAuthGuard) instead.',
    );
  }
}
