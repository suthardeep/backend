import { Injectable } from '@nestjs/common';
import { JwtService as NestJwtService } from '@nestjs/jwt';
import { JwtPayload, TokenPair } from '../types';

@Injectable()
export class CustomJwtService {
  constructor(private readonly jwtService: NestJwtService) {}

  generateTokenPair(payload: Partial<JwtPayload>): TokenPair {

    if (!payload.sub || !payload.type || !payload.role) {
      throw new Error('Missing required fields for token generation');
    }

    // Simplified JWT: Only type + role
    // type: admin | warehouse | vendor | customer
    // role: super_admin | sub_admin | admin_staff | warehouse_user | warehouse_manager | vendor_owner | customer
    // Permissions are loaded from profile API, NOT stored in JWT
    const enrichedPayload = {
      sub: payload.sub,
      email: payload.email,
      type: payload.type,
      role: payload.role,
      auth_source: payload.auth_source || 'local',
      warehouseId: payload.warehouseId,
      vendorId: payload.vendorId,
    };

    const accessToken = this.jwtService.sign(enrichedPayload, {
      expiresIn: '1h',
      issuer: 'aavak-backend',
    });

    const refreshToken = this.jwtService.sign(
      { sub: payload.sub, type: payload.type },
      {
        expiresIn: '7d',
      },
    );

    return {
      accessToken,
      refreshToken,
    };
  }

  verifyToken(token: string): JwtPayload {
    try {
      return this.jwtService.verify<JwtPayload>(token);
    } catch {
      throw new Error('Invalid or expired token');
    }
  }

  refreshAccessToken(refreshToken: string, fullPayload: JwtPayload): string {
    this.verifyToken(refreshToken);

    // Remove iat and exp from payload to avoid conflicts with expiresIn option
    const { iat, exp, ...payloadWithoutTimestamps } = fullPayload;

    return this.jwtService.sign(payloadWithoutTimestamps, {
      expiresIn: '1h',
      issuer: 'aavak-backend',
    });
  }
}
