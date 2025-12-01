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
        phone: (ssoUserData as Record<string, unknown>)?.phone as
          | string
          | undefined,
        email: customer.email,
        fullName: customer.fullName,
        platforms:
          (
            (ssoUserData as Record<string, unknown>)?.platforms as
              | Array<Record<string, unknown>>
              | undefined
          )?.map((p: Record<string, unknown>) => p.platform as string) || [],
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
      const typedSsoData = ssoUserData as Record<string, unknown> | undefined;
      return {
        id: customerProfile?.id || null,
        aavakUserId: keycloakUserId,
        phone: (typedSsoData?.phone as string | undefined) || null,
        email: customerProfile?.email || null,
        fullName: customerProfile?.fullName || null,
        platforms:
          (
            typedSsoData?.platforms as
              | Array<Record<string, unknown>>
              | undefined
          )?.map((p: Record<string, unknown>) => p.platform as string) || [],
        phoneVerified: !!ssoUserData,
        emailVerified: false,
        isActive: true,
        deviceId:
          ((
            typedSsoData?.devices as Array<Record<string, unknown>> | undefined
          )?.[0]?.deviceId as string | undefined) || null,
        fcmToken:
          ((
            typedSsoData?.devices as Array<Record<string, unknown>> | undefined
          )?.[0]?.fcmToken as string | undefined) || null,
        hashToken:
          ((
            typedSsoData?.devices as Array<Record<string, unknown>> | undefined
          )?.[0]?.hashToken as string | undefined) || null,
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
