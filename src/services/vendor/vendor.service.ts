import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Vendor } from '../../database/vendor/entities/vendor.entity';

@Injectable()
export class VendorService {
  constructor(
    @InjectRepository(Vendor)
    private vendorRepository: Repository<Vendor>,
  ) {}

  async findByKeycloakId(keycloakUserId: string): Promise<Vendor | null> {
    return this.vendorRepository.findOne({
      where: { keycloakUserId },
    });
  }

  async hasProfile(keycloakUserId: string): Promise<boolean> {
    const vendor = await this.findByKeycloakId(keycloakUserId);
    return !!vendor;
  }
}
