import { Injectable } from '@nestjs/common';
import { BaseTypeGuard } from './base-type.guard';

@Injectable()
export class VendorGuard extends BaseTypeGuard {
  constructor() {
    super(['vendor'], 'Access denied. Vendor privileges required.');
  }
}
