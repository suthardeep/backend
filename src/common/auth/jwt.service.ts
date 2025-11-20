import { Injectable } from '@nestjs/common';
import { JwtService as NestJwtService } from '@nestjs/jwt';

export interface JwtPayload {
  sub: string; // user id
  email: string;
  role: string;
  type: 'admin' | 'warehouse' | 'vendor-staff';
  warehouseId?: string; // for warehouse users
  vendorId?: string; // for vendor staff
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

@Injectable()
export class CustomJwtService {
  constructor(private readonly jwtService: NestJwtService) {}

  generateTokenPair(payload: JwtPayload): TokenPair {
    const accessToken = this.jwtService.sign(payload, {
      expiresIn: '1h',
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

  async refreshAccessToken(
    refreshToken: string,
    fullPayload: JwtPayload,
  ): Promise<string> {
    // Verify refresh token is valid
    await this.verifyToken(refreshToken);

    // Generate new access token with full payload
    return this.jwtService.sign(fullPayload, {
      expiresIn: '1h',
    });
  }
}
