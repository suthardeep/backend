import { Injectable } from '@nestjs/common';
import { BaseTypeGuard } from './base-type.guard';

@Injectable()
export class CustomerGuard extends BaseTypeGuard {
  constructor() {
    super(['customer'], 'Access denied. Customer privileges required.');
  }
}
