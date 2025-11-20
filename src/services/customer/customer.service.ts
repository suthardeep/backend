import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Customer } from '../../database/customer/entities/customer.entity';

@Injectable()
export class CustomerService {
  constructor(
    @InjectRepository(Customer)
    private customerRepository: Repository<Customer>,
  ) {}

  async findByKeycloakId(keycloakUserId: string): Promise<Customer | null> {
    return this.customerRepository.findOne({
      where: { keycloakUserId },
    });
  }

  async hasProfile(keycloakUserId: string): Promise<boolean> {
    const customer = await this.findByKeycloakId(keycloakUserId);
    return !!customer;
  }
}
