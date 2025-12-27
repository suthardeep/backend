import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { JwtPayload } from '../types';

@Injectable()
export class SuperAdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const user = request.user as JwtPayload;  
    // console.log('SuperAdminGuard - User Payload:', user);
    // Check if user type is admin and role is super_admin
    return user?.type === 'admin' && user?.role === 'super_admin';
  }
}
