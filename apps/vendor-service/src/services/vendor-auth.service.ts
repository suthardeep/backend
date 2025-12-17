import {
    Injectable,
    NotFoundException,
    UnauthorizedException,
    InternalServerErrorException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Vendor } from '../entities/vendor.entity';
import { CustomJwtService } from '../../../../common/src/auth/jwt.service';
import { JwtPayload, TokenPair } from '../../../../common/src/types';
import { SsoClientService } from '../../../../common/src/services/sso-client.service';
import { VendorVerifyOtpDto } from '../dto/vendor-verify-otp.dto';

@Injectable()
export class VendorAuthService {
    constructor(
        @InjectRepository(Vendor)
        private readonly vendorRepository: Repository<Vendor>,
        private readonly customJwtService: CustomJwtService,
        private readonly ssoClientService: SsoClientService,
    ) { }

    /**
     * Verify OTP and return custom JWT with vendor.id in sub
     * Creates vendor if doesn't exist
     */
    async verifyOtp(dto: VendorVerifyOtpDto): Promise<TokenPair> {
        try {
            // 1. Verify OTP with SSO service (same as auth service)
            const ssoResponse = await this.ssoClientService.verifyOtp(
                dto.phone,
                dto.otp,
                dto.deviceId,
                dto.fcmToken,
                dto.referralCode,
            );

            if (!ssoResponse || !ssoResponse.user || !ssoResponse.user.id) {
                throw new UnauthorizedException('Invalid OTP or verification failed');
            }

            const keycloakUserId = ssoResponse.user.id;
            const phone = ssoResponse.user.phone;

            // 2. Find or create vendor by keycloakUserId
            let vendor = await this.vendorRepository.findOne({
                where: { keycloakUserId },
            });

            if (!vendor) {
                // Create new vendor with keycloakUserId
                vendor = this.vendorRepository.create({
                    keycloakUserId,
                    mobile: phone,
                    mobileIsVerified: true, // OTP verified
                    emailIsVerified: false,
                });

                vendor = await this.vendorRepository.save(vendor);
            }

            // 3. Generate custom JWT with vendor.id in sub
            const payload: Partial<JwtPayload> = {
                sub: vendor.id, // ✅ MySQL UUID (not keycloakUserId!)
                email: vendor.email,
                type: 'vendor',
                role: 'vendor_owner', // Default role for vendor owners
                vendorId: vendor.id, // Same as sub
                auth_source: 'local',
            };

            // 4. Return custom JWT tokens
            return this.customJwtService.generateTokenPair(payload);
        } catch (error) {
            if (
                error instanceof UnauthorizedException ||
                error instanceof NotFoundException
            ) {
                throw error;
            }

            const message = error instanceof Error ? error.message : 'Unknown error';
            throw new InternalServerErrorException(
                `Failed to verify OTP: ${message}`,
            );
        }
    }

    /**
     * Refresh access token using refresh token
     */
    async refreshToken(refreshToken: string): Promise<{ accessToken: string }> {
        try {
            // 1. Decode and verify refresh token
            const decoded = this.customJwtService.verifyToken(refreshToken);

            if (!decoded || !decoded.sub) {
                throw new UnauthorizedException('Invalid refresh token');
            }

            // 2. Verify vendor still exists and is active
            const vendor = await this.vendorRepository.findOne({
                where: { id: decoded.sub },
                relations: ['details'],
            });

            if (!vendor) {
                throw new NotFoundException('Vendor not found');
            }

            // Optional: Check if vendor is active
            if (vendor.details && !vendor.details.isActive) {
                throw new UnauthorizedException('Vendor account is inactive');
            }

            // 3. Generate new access token with same payload
            const newPayload: Partial<JwtPayload> = {
                sub: vendor.id,
                email: vendor.email,
                type: 'vendor',
                role: decoded.role || 'vendor_owner',
                vendorId: vendor.id,
                auth_source: 'local',
            };

            // Generate new token pair (which includes new access token)
            const tokens = this.customJwtService.generateTokenPair(newPayload);

            return { accessToken: tokens.accessToken };
        } catch (error) {
            if (
                error instanceof UnauthorizedException ||
                error instanceof NotFoundException
            ) {
                throw error;
            }

            const message = error instanceof Error ? error.message : 'Unknown error';
            throw new InternalServerErrorException(
                `Failed to refresh token: ${message}`,
            );
        }
    }
}
