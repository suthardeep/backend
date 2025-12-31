import { Injectable, BadRequestException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios, { AxiosError } from 'axios';

// Standardized SSO API Response Interfaces
export interface SsoApiResponse<T> {
  statusCode: number;
  data: T;
  message: string | string[];
}

// SSO Response Data Interfaces
export interface SsoSendOtpData {
  expiresIn: number;
}

export interface SsoAuthTokensData {
  accessToken: string;
  refreshToken: string;
  hashToken: string;
  user: {
    id: string;
    phone: string;
    platforms: Array<{ platform: string; role: string }>;
    referralCode?: string;
    referredByCode?: string;
    referralCount?: number;
  };
}

export interface SsoRefreshTokenData {
  accessToken: string;
  refreshToken: string;
}

export interface SsoUserProfileData {
  id: string;
  phone: string;
  platforms: Array<{ platform: string; role: string }>;
  devices: Array<{
    deviceId: string;
    fcmToken?: string;
    hashToken: string;
    lastSeen: string;
  }>;
  referralCode?: string;
  referredByCode?: string;
  referralCount?: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface SsoLogoutData {
  success: boolean;
}

// Legacy interfaces for internal aavak-v2 compatibility
export interface SsoTokenResponse {
  accessToken: string;
  refreshToken: string;
  hashToken?: string;
  user: {
    id: string;
    phone: string;
    platforms: Array<{ platform: string; role: string }>;
    referralCode?: string;
    referredByCode?: string;
    referralCount?: number;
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
  referralCode?: string;
  referredByCode?: string;
  referralCount?: number;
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
      this.configService.get<string>('SSO_BASE_URL') ||
      'http://localhost:3001/api/v1';
    this.currentPlatform =
      this.configService.get<string>('CURRENT_PLATFORM') || 'aavak-retail';
  }

  private extractErrorMessage(error: AxiosError): string {
    const responseData = error.response?.data;

    if (responseData && typeof responseData === 'object') {
      const ssoResponse = responseData as SsoApiResponse<null>;
      if (ssoResponse.message) {
        return Array.isArray(ssoResponse.message)
          ? ssoResponse.message.join(', ')
          : ssoResponse.message;
      }
    }

    return error.message || 'Unknown error occurred';
  }

  async sendOtp(
    phone: string,
    deviceId?: string,
  ): Promise<{ message: string; expiresIn: number }> {
    try {
      const payload: Record<string, unknown> = {
        phone,
        platform: this.currentPlatform,
      };

      if (deviceId !== undefined && deviceId !== null) {
        payload.deviceId = String(deviceId);
      }

      const response = await axios.post(
        `${this.ssoBaseUrl}/auth/otp/send`,
        payload,
      );

      const ssoResponse = response.data as SsoApiResponse<SsoSendOtpData>;
      this.logger.log(`OTP sent to ${phone} via SSO service`);

      return {
        message: Array.isArray(ssoResponse.message)
          ? ssoResponse.message.join(', ')
          : ssoResponse.message,
        expiresIn: ssoResponse.data.expiresIn,
      };
    } catch (error) {
      const axiosError = error as AxiosError;
      const errorMessage = this.extractErrorMessage(axiosError);
      this.logger.error('Failed to send OTP via SSO:', errorMessage);
      throw new BadRequestException(`Failed to send OTP: ${errorMessage}`);
    }
  }

  async verifyOtp(
    phone: string,
    otp: string,
    deviceId?: string,
    fcmToken?: string,
    referralCode?: string,
  ): Promise<SsoTokenResponse> {
    try {
      const payload: Record<string, unknown> = {
        phone,
        otp,
        platform: this.currentPlatform,
      };

      if (deviceId !== undefined && deviceId !== null) {
        payload.deviceId = String(deviceId);
      }

      if (fcmToken !== undefined && fcmToken !== null) {
        payload.fcmToken = String(fcmToken);
      }

      if (referralCode !== undefined && referralCode !== null) {
        payload.referralCode = String(referralCode);
      }

      const response = await axios.post(
        `${this.ssoBaseUrl}/auth/otp/verify`,
        payload,
      );

      const ssoResponse = response.data as SsoApiResponse<SsoAuthTokensData>;
      this.logger.log(`OTP verified for ${phone} via SSO service`);

      return {
        accessToken: ssoResponse.data.accessToken,
        refreshToken: ssoResponse.data.refreshToken,
        hashToken: ssoResponse.data.hashToken,
        user: ssoResponse.data.user,
      };
    } catch (error) {
      const axiosError = error as AxiosError;
      const errorMessage = this.extractErrorMessage(axiosError);
      this.logger.error('Failed to verify OTP via SSO:', errorMessage);
      throw new BadRequestException(`Failed to verify OTP: ${errorMessage}`);
    }
  }

  async refreshToken(
    refreshToken: string,
    deviceId: string,
    fcmToken?: string,
  ): Promise<SsoTokenResponse> {
    try {
      const payload: Record<string, unknown> = {
        refreshToken,
        deviceId: String(deviceId),
      };

      if (fcmToken !== undefined && fcmToken !== null) {
        payload.fcmToken = String(fcmToken);
      }

      const response = await axios.post(`${this.ssoBaseUrl}/auth/refresh`, payload);

      const ssoResponse = response.data as SsoApiResponse<SsoRefreshTokenData>;
      this.logger.log(`Token refreshed via SSO service`);

      return {
        accessToken: ssoResponse.data.accessToken,
        refreshToken: ssoResponse.data.refreshToken,
        user: { id: '', phone: '', platforms: [] }, // Refresh token doesn't return user data
      };
    } catch (error) {
      const axiosError = error as AxiosError;
      const errorMessage = this.extractErrorMessage(axiosError);
      this.logger.error('Failed to refresh token via SSO:', errorMessage);
      throw new BadRequestException(`Failed to refresh token: ${errorMessage}`);
    }
  }

  async crossAppLogin(
    sourceApp: string,
    targetApp: string,
    hashToken: string,
    deviceId?: string,
  ): Promise<SsoTokenResponse> {
    try {
      const payload: Record<string, unknown> = {
        sourceApp,
        targetApp,
        hashToken,
      };

      if (deviceId !== undefined && deviceId !== null) {
        payload.deviceId = String(deviceId);
      }

      const response = await axios.post(`${this.ssoBaseUrl}/auth/cross-app-login`, payload);

      const ssoResponse = response.data as SsoApiResponse<SsoAuthTokensData>;
      this.logger.log(
        `Cross-app login from ${sourceApp} to ${targetApp} via SSO service`,
      );

      return {
        accessToken: ssoResponse.data.accessToken,
        refreshToken: ssoResponse.data.refreshToken,
        hashToken: ssoResponse.data.hashToken,
        user: ssoResponse.data.user,
      };
    } catch (error) {
      const axiosError = error as AxiosError;
      const errorMessage = this.extractErrorMessage(axiosError);
      this.logger.error('Failed cross-app login via SSO:', errorMessage);
      throw new BadRequestException(`Cross-app login failed: ${errorMessage}`);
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

      const ssoResponse = response.data as SsoApiResponse<SsoUserProfileData>;
      this.logger.log(`Retrieved user profile for ${userId} via SSO service`);

      return {
        id: ssoResponse.data.id,
        phone: ssoResponse.data.phone,
        platforms: ssoResponse.data.platforms,
        devices: ssoResponse.data.devices,
        referralCode: ssoResponse.data.referralCode,
        referredByCode: ssoResponse.data.referredByCode,
        referralCount: ssoResponse.data.referralCount,
        createdAt: ssoResponse.data.createdAt.toString(),
        updatedAt: ssoResponse.data.updatedAt.toString(),
      };
    } catch (error) {
      const axiosError = error as AxiosError;
      const errorMessage = this.extractErrorMessage(axiosError);
      this.logger.error('Failed to get user profile via SSO:', errorMessage);
      throw new BadRequestException(
        `Failed to get user profile: ${errorMessage}`,
      );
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

      const ssoResponse = response.data as SsoApiResponse<SsoLogoutData>;
      this.logger.log(`User ${userId} logged out via SSO service`);

      return {
        message: Array.isArray(ssoResponse.message)
          ? ssoResponse.message.join(', ')
          : ssoResponse.message,
      };
    } catch (error) {
      const axiosError = error as AxiosError;
      const errorMessage = this.extractErrorMessage(axiosError);
      this.logger.error('Failed to logout user via SSO:', errorMessage);
      throw new BadRequestException(`Failed to logout user: ${errorMessage}`);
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