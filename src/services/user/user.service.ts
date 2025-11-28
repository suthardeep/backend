/* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-return */
import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AavakUser } from '../../database/core/entities/aavak-user.entity';
import { Customer } from '../../database/customer/entities/customer.entity';
import { CustomerService } from '../customer/customer.service';
import { SsoClientService } from '../sso/sso-client.service';

@Injectable()
export class UserService {
  constructor(
    @InjectRepository(AavakUser)
    private aavakUserRepository: Repository<AavakUser>,

    @InjectRepository(Customer)
    private customerRepository: Repository<Customer>,

    private customerService: CustomerService,
    private ssoClientService: SsoClientService,
  ) {}

  async createCustomerProfile(
    keycloakUserId: string,
    profileData: {
      email?: string;
      fullName?: string;
    },
  ) {
    try {
      // Check if user exists
      const user = await this.aavakUserRepository.findOne({
        where: { keycloakUserId },
      });

      if (!user) {
        throw new BadRequestException('User not found');
      }

      // Check if customer profile already exists
      const existingCustomer = await this.customerRepository.findOne({
        where: { keycloakUserId },
      });

      if (existingCustomer) {
        throw new BadRequestException('Customer profile already exists');
      }

      // Create customer profile
      const customer = await this.customerRepository.save({
        keycloakUserId,
        email: profileData.email,
        fullName: profileData.fullName,
        isCompleted: true,
      });

      return {
        id: customer.id,
        aavakUserId: user.keycloakUserId,
        phone: user.phone,
        email: customer.email,
        fullName: customer.fullName,
        platforms: user.platforms,
        phoneVerified: user.phoneVerified,
        emailVerified: user.emailVerified,
        isNewProfile: false,
        hasCustomerProfile: true,
        createdAt: customer.createdAt,
        updatedAt: customer.updatedAt,
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      throw new BadRequestException(
        'Failed to create customer profile: ' + message,
      );
    }
  }

  async getProfile(keycloakUserId: string, authHeader?: string) {
    try {
      console.log('Fetching profile for Keycloak User ID:', keycloakUserId);

      // First, get user data from SSO (always available)
      let ssoUserData;
      try {
        if (authHeader) {
          ssoUserData = await this.ssoClientService.getUserProfile(
            keycloakUserId,
            authHeader.replace('Bearer ', ''),
          );
        }
      } catch (error) {
        console.log(
          'Could not fetch SSO profile, will use local data only:',
          error,
        );
      }

      // Check if user exists in local database
      const localUser = await this.aavakUserRepository.findOne({
        where: { keycloakUserId },
      });

      // Check if customer profile exists in local database
      const customerProfile = await this.customerRepository.findOne({
        where: { keycloakUserId },
      });

      const hasCustomerProfile = !!customerProfile;

      // Combine SSO data + local data
      return {
        id: customerProfile?.id || null,
        aavakUserId: keycloakUserId,
        phone: ssoUserData?.phone || localUser?.phone || null,
        email: customerProfile?.email || localUser?.email || null,
        fullName: customerProfile?.fullName || localUser?.fullName || null,
        platforms:
          ssoUserData?.platforms?.map((p: any) => p.platform) ||
          localUser?.platforms ||
          [],
        phoneVerified: !!ssoUserData || localUser?.phoneVerified || false,
        emailVerified: localUser?.emailVerified || false,
        isActive: localUser?.isActive ?? true,
        deviceId:
          ssoUserData?.devices?.[0]?.deviceId || localUser?.deviceId || null,
        fcmToken:
          ssoUserData?.devices?.[0]?.fcmToken || localUser?.fcmToken || null,
        hashToken:
          ssoUserData?.devices?.[0]?.hashToken || localUser?.hashToken || null,
        isNewProfile: !hasCustomerProfile, // User doesn't have customer profile yet
        hasCustomerProfile,
        hasLocalRecord: !!localUser, // Whether user exists in local DB
        createdAt:
          customerProfile?.createdAt || localUser?.createdAt || new Date(),
        updatedAt:
          customerProfile?.updatedAt || localUser?.updatedAt || new Date(),
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      throw new BadRequestException('Failed to get profile: ' + message);
    }
  }
}
