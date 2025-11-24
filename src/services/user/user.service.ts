import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AavakUser } from '../../database/core/entities/aavak-user.entity';
import { Customer } from '../../database/customer/entities/customer.entity';
import { CustomerService } from '../customer/customer.service';

@Injectable()
export class UserService {
  constructor(
    @InjectRepository(AavakUser)
    private aavakUserRepository: Repository<AavakUser>,

    @InjectRepository(Customer)
    private customerRepository: Repository<Customer>,

    private customerService: CustomerService,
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

  async getProfile(keycloakUserId: string) {
    try {
      const user = await this.aavakUserRepository.findOne({
        where: { keycloakUserId },
      });

      if (!user) {
        throw new BadRequestException('User not found');
      }

      // Check if customer profile exists
      const customerProfile = await this.customerRepository.findOne({
        where: { keycloakUserId },
      });

      const hasCustomerProfile = !!customerProfile;

      return {
        id: customerProfile?.id || null, // Only use customer ID if exists, null otherwise
        aavakUserId: user.keycloakUserId, // Renamed from keycloakUserId
        phone: user.phone,
        email: customerProfile?.email || user.email,
        fullName: customerProfile?.fullName || user.fullName,
        platforms: user.platforms,
        phoneVerified: user.phoneVerified,
        emailVerified: user.emailVerified,
        isActive: user.isActive,
        deviceId: user.deviceId,
        fcmToken: user.fcmToken,
        hashToken: user.hashToken,
        isNewProfile: !hasCustomerProfile, // Only check customer profile
        hasCustomerProfile,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      throw new BadRequestException('Failed to get profile: ' + message);
    }
  }
}
