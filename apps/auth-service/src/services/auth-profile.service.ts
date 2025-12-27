import {
  Injectable,
  NotFoundException,
  HttpException,
  InternalServerErrorException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AavakUser } from '../../../../common/src/entities';

@Injectable()
export class AuthProfileService {
  constructor(
    @InjectRepository(AavakUser)
    private aavakUserRepository: Repository<AavakUser>,
  ) {}

  async getAuthProfile(keycloakUserId: string) {
    try {
      const user = await this.aavakUserRepository.findOne({
        where: { keycloakUserId },
      });

      if (!user) {
        throw new NotFoundException('User not found');
      }

      // Return only Keycloak/AavakUser data - no customer/vendor specifics
      return {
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
      };
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      const message = error instanceof Error ? error.message : 'Unknown error';
      throw new InternalServerErrorException(
        'Failed to get auth profile: ' + message,
      );
    }
  }
}
