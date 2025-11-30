import {
  Controller,
  Post,
  Get,
  Body,
  Headers,
  BadRequestException,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { ResponseUtil } from '../../../../common/src/utils/response.util';
import { CustomerService } from '../services/customer.service';
import { CreateCustomerProfileDto } from '../dto/create-customer-profile.dto';

@ApiTags('Customer Profile')
@Controller('customer')
export class CustomerProfileController {
  constructor(private readonly customerService: CustomerService) {}

  @Post('profile')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create customer profile' })
  async createProfile(
    @Headers('authorization') authHeader: string,
    @Body() dto: CreateCustomerProfileDto,
  ) {
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new BadRequestException('Authorization header required');
    }

    // Extract user ID from token - for now we'll decode it
    const token = authHeader.substring(7);
    // TODO: Proper token validation
    const decoded = JSON.parse(
      Buffer.from(token.split('.')[1], 'base64').toString(),
    );
    const keycloakUserId = decoded.sub;

    const result = await this.customerService.createCustomerProfile(
      keycloakUserId,
      dto,
      authHeader,
    );

    return ResponseUtil.created(
      result,
      'Customer profile created successfully',
    );
  }

  @Get('profile')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get customer profile' })
  async getProfile(@Headers('authorization') authHeader: string) {
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new BadRequestException('Authorization header required');
    }

    // Extract user ID from token - for now we'll decode it
    const token = authHeader.substring(7);
    // TODO: Proper token validation
    const decoded = JSON.parse(
      Buffer.from(token.split('.')[1], 'base64').toString(),
    );
    const keycloakUserId = decoded.sub;

    const result = await this.customerService.getProfile(
      keycloakUserId,
      authHeader,
    );

    return ResponseUtil.success(
      result,
      'Customer profile retrieved successfully',
      HttpStatus.OK,
    );
  }
}
