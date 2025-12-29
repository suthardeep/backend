import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Req,
  HttpStatus,
  UseFilters,
  UseInterceptors,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiResponse,
} from '@nestjs/swagger';
import { HttpExceptionFilter } from '../../../../common/src/filters';
import { TransformInterceptor } from '../../../../common/src/interceptors';
import { JwtAuthGuard } from '../../../../common/src/guards/jwt-auth.guard';
import { CustomerGuard } from '../../../../common/src/guards/customer.guard';
import { AuthenticatedRequest } from '../../../../common/src/types/auth.types';
import { AddressService } from '../services/address.service';
import { CreateAddressDto } from '../dto/create-address.dto';
import { UpdateAddressDto } from '../dto/update-address.dto';
import { AddressResponseDto } from '../dto/address-response.dto';

@ApiTags('Address')
@Controller('addresses')
@UseFilters(HttpExceptionFilter)
@UseInterceptors(TransformInterceptor)
@UseGuards(JwtAuthGuard, CustomerGuard)
@ApiBearerAuth('bearerAuth')
export class AddressController {
  constructor(private readonly addressService: AddressService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new address' })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Address created successfully',
    type: AddressResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Invalid or expired token',
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Customer privileges required',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid input data',
  })
  async create(
    @Req() req: AuthenticatedRequest,
    @Body() dto: CreateAddressDto,
  ): Promise<AddressResponseDto> {
    const customerId = req.user.sub;
    return await this.addressService.create(customerId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all addresses for the authenticated customer' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Addresses retrieved successfully',
    type: [AddressResponseDto],
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Invalid or expired token',
  })
  async findAll(
    @Req() req: AuthenticatedRequest,
  ): Promise<AddressResponseDto[]> {
    const customerId = req.user.sub;
    return await this.addressService.findAllByCustomer(customerId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a single address by ID' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Address retrieved successfully',
    type: AddressResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Address not found',
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'You can only access your own addresses',
  })
  async findOne(
    @Req() req: AuthenticatedRequest,
    @Param('id') id: string,
  ): Promise<AddressResponseDto> {
    const customerId = req.user.sub;
    return await this.addressService.findOne(id, customerId);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update an address' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Address updated successfully',
    type: AddressResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Address not found',
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'You can only update your own addresses',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid input data',
  })
  async update(
    @Req() req: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() dto: UpdateAddressDto,
  ): Promise<AddressResponseDto> {
    const customerId = req.user.sub;
    return await this.addressService.update(id, customerId, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete an address' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Address deleted successfully',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Address not found',
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'You can only delete your own addresses',
  })
  async delete(
    @Req() req: AuthenticatedRequest,
    @Param('id') id: string,
  ): Promise<{ message: string }> {
    const customerId = req.user.sub;
    await this.addressService.delete(id, customerId);
    return { message: 'Address deleted successfully' };
  }

  @Patch(':id/set-default')
  @ApiOperation({ summary: 'Set an address as default' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Address set as default successfully',
    type: AddressResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Address not found',
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'You can only modify your own addresses',
  })
  async setDefault(
    @Req() req: AuthenticatedRequest,
    @Param('id') id: string,
  ): Promise<AddressResponseDto> {
    const customerId = req.user.sub;
    return await this.addressService.setDefault(id, customerId);
  }
}
