import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class SsoJwtAuthGuard extends AuthGuard('sso-jwt') {}
