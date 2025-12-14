import { Injectable } from '@nestjs/common';
import { BaseTypeGuard } from './base-type.guard';

@Injectable()
export class WarehouseGuard extends BaseTypeGuard {
  constructor() {
    super(['warehouse'], 'Access denied. Warehouse user privileges required.');
  }
}
