import { Injectable } from '@nestjs/common';
import { JwtService as NestJwtService } from '@nestjs/jwt';
import { JwtPayload,TokenPair } from '../types';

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

  refreshAccessToken(refreshToken: string, fullPayload: JwtPayload): string {
    this.verifyToken(refreshToken);
    return this.jwtService.sign(fullPayload, {
      expiresIn: '1h',
    });
  }
}
