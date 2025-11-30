import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Customer } from '../entities/customer.entity';
import { SsoClientService } from '../../../../common/src/services/sso-client.service';

@Injectable()
export class CustomerService {
  constructor(
    @InjectRepository(Customer)
    private customerRepository: Repository<Customer>,
    private ssoClientService: SsoClientService,
  ) {}

  // Original customer service methods
  async findByKeycloakId(keycloakUserId: string): Promise<Customer | null> {
    return this.customerRepository.findOne({
      where: { keycloakUserId },
    });
  }

  async hasProfile(keycloakUserId: string): Promise<boolean> {
    const customer = await this.findByKeycloakId(keycloakUserId);
    return !!customer;
  }

  // Merged user service methods
  async createCustomerProfile(
    keycloakUserId: string,
    profileData: {
      email?: string;
      fullName?: string;
    },
    authHeader?: string,
  ) {
    try {
      // Check if user exists in SSO
      let ssoUserData;
      try {
        if (authHeader) {
          ssoUserData = await this.ssoClientService.getUserProfile(
            keycloakUserId,
            authHeader.replace('Bearer ', ''),
          );
        }
      } catch {
        throw new BadRequestException('User not found in SSO system');
      }

      if (!ssoUserData) {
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
        aavakUserId: keycloakUserId,
        phone: ssoUserData.phone,
        email: customer.email,
        fullName: customer.fullName,
        platforms: ssoUserData.platforms?.map((p: any) => p.platform) || [],
        phoneVerified: true,
        emailVerified: false,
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

      // Get user data from SSO
      let ssoUserData;
      try {
        if (authHeader) {
          ssoUserData = await this.ssoClientService.getUserProfile(
            keycloakUserId,
            authHeader.replace('Bearer ', ''),
          );
        }
      } catch (error) {
        console.log('Could not fetch SSO profile:', error);
      }

      // Check if customer profile exists
      const customerProfile = await this.customerRepository.findOne({
        where: { keycloakUserId },
      });

      const hasCustomerProfile = !!customerProfile;

      // Combine SSO data + customer profile data
      return {
        id: customerProfile?.id || null,
        aavakUserId: keycloakUserId,
        phone: ssoUserData?.phone || null,
        email: customerProfile?.email || null,
        fullName: customerProfile?.fullName || null,
        platforms: ssoUserData?.platforms?.map((p: any) => p.platform) || [],
        phoneVerified: !!ssoUserData,
        emailVerified: false,
        isActive: true,
        deviceId: ssoUserData?.devices?.[0]?.deviceId || null,
        fcmToken: ssoUserData?.devices?.[0]?.fcmToken || null,
        hashToken: ssoUserData?.devices?.[0]?.hashToken || null,
        isNewProfile: !hasCustomerProfile,
        hasCustomerProfile,
        createdAt: customerProfile?.createdAt || new Date(),
        updatedAt: customerProfile?.updatedAt || new Date(),
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      throw new BadRequestException('Failed to get profile: ' + message);
    }
  }
}
