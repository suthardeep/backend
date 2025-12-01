import {
  Controller,
  Post,
  Get,
  Body,
  Headers,
  BadRequestException,
  HttpStatus,
  UseFilters,
  UseInterceptors,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiResponse,
} from '@nestjs/swagger';
import { HttpExceptionFilter } from '../../../../common/src/filters';
import { TransformInterceptor } from '../../../../common/src/interceptors';
import { CustomerService } from '../services/customer.service';
import { CreateCustomerProfileDto } from '../dto/create-customer-profile.dto';

@ApiTags('Customer Profile')
@Controller('customer')
@UseFilters(HttpExceptionFilter)
@ApiBearerAuth()
export class CustomerProfileController {
  constructor(private readonly customerService: CustomerService) {}

  @Post('profile')
  @UseInterceptors(TransformInterceptor)
  @ApiOperation({ summary: 'Create customer profile' })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Customer profile created successfully',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid input or profile already exists',
  })
  async createProfile(
    @Headers('authorization') authHeader: string,
    @Body() dto: CreateCustomerProfileDto,
  ): Promise<unknown> {
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new BadRequestException('Authorization header required');
    }

    const token = authHeader.substring(7);
    const decoded = JSON.parse(
      Buffer.from(token.split('.')[1], 'base64').toString(),
    ) as Record<string, unknown>;
    const keycloakUserId = decoded.sub as string;

    return await this.customerService.createCustomerProfile(
      keycloakUserId,
      dto,
      authHeader,
    );
  }

  @Get('profile')
  @UseInterceptors(TransformInterceptor)
  @ApiOperation({ summary: 'Get customer profile' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Customer profile retrieved successfully',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid authorization header',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Profile not found',
  })
  async getProfile(
    @Headers('authorization') authHeader: string,
  ): Promise<unknown> {
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new BadRequestException('Authorization header required');
    }

    const token = authHeader.substring(7);
    const decoded = JSON.parse(
      Buffer.from(token.split('.')[1], 'base64').toString(),
    ) as Record<string, unknown>;
    const keycloakUserId = decoded.sub as string;

    return await this.customerService.getProfile(keycloakUserId, authHeader);
  }
}
