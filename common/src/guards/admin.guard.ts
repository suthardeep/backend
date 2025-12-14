import { Injectable } from '@nestjs/common';
import { BaseTypeGuard } from './base-type.guard';

@Injectable()
export class AdminGuard extends BaseTypeGuard {
  constructor() {
    super(['admin'], 'Access denied. Admin privileges required.');
  }
}
