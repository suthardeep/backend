import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Address, AddressType } from '../entities/address.entity';
import { CreateAddressDto } from '../dto/create-address.dto';
import { UpdateAddressDto } from '../dto/update-address.dto';
import { AddressResponseDto } from '../dto/address-response.dto';

@Injectable()
export class AddressService {
  constructor(
    @InjectRepository(Address)
    private addressRepository: Repository<Address>,
  ) {}

  async create(
    customerId: string,
    dto: CreateAddressDto,
  ): Promise<AddressResponseDto> {
    if (dto.isDefault) {
      await this.addressRepository.update(
        { customerId, isDefault: true },
        { isDefault: false },
      );
    }

    const address = this.addressRepository.create({
      ...dto,
      customerId,
      country: dto.country || 'India',
      addressType: dto.addressType || AddressType.HOME,
    });

    const saved = await this.addressRepository.save(address);
    return this.toResponseDto(saved);
  }

  async findAllByCustomer(customerId: string): Promise<AddressResponseDto[]> {
    const addresses = await this.addressRepository.find({
      where: { customerId },
      order: { isDefault: 'DESC', createdAt: 'DESC' },
    });

    return addresses.map((addr) => this.toResponseDto(addr));
  }

  async findOne(id: string, customerId: string): Promise<AddressResponseDto> {
    const address = await this.addressRepository.findOne({ where: { id } });

    if (!address) {
      throw new NotFoundException('Address not found');
    }

    if (address.customerId !== customerId) {
      throw new ForbiddenException('You can only access your own addresses');
    }

    return this.toResponseDto(address);
  }

  async update(
    id: string,
    customerId: string,
    dto: UpdateAddressDto,
  ): Promise<AddressResponseDto> {
    const address = await this.addressRepository.findOne({ where: { id } });

    if (!address) {
      throw new NotFoundException('Address not found');
    }

    if (address.customerId !== customerId) {
      throw new ForbiddenException('You can only update your own addresses');
    }

    Object.assign(address, dto);

    const updated = await this.addressRepository.save(address);
    return this.toResponseDto(updated);
  }

  async delete(id: string, customerId: string): Promise<void> {
    const address = await this.addressRepository.findOne({ where: { id } });

    if (!address) {
      throw new NotFoundException('Address not found');
    }

    if (address.customerId !== customerId) {
      throw new ForbiddenException('You can only delete your own addresses');
    }

    await this.addressRepository.remove(address);
  }

  async setDefault(
    id: string,
    customerId: string,
  ): Promise<AddressResponseDto> {
    const address = await this.addressRepository.findOne({ where: { id } });

    if (!address) {
      throw new NotFoundException('Address not found');
    }

    if (address.customerId !== customerId) {
      throw new ForbiddenException('You can only modify your own addresses');
    }

    await this.addressRepository.update(
      { customerId, isDefault: true },
      { isDefault: false },
    );

    address.isDefault = true;
    const updated = await this.addressRepository.save(address);

    return this.toResponseDto(updated);
  }

  private toResponseDto(address: Address): AddressResponseDto {
    return {
      id: address.id,
      customerId: address.customerId,
      fullName: address.fullName,
      phone: address.phone,
      addressLine1: address.addressLine1,
      addressLine2: address.addressLine2,
      landmark: address.landmark,
      city: address.city,
      state: address.state,
      pincode: address.pincode,
      country: address.country,
      addressType: address.addressType,
      latitude: address.latitude ? Number(address.latitude) : undefined,
      longitude: address.longitude ? Number(address.longitude) : undefined,
      isDefault: address.isDefault,
      createdAt: address.createdAt,
      updatedAt: address.updatedAt,
    };
  }
}
