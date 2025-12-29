import {
  Controller,
  Get,
  Patch,
  Body,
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
import { AuthenticatedRequest } from '../../../../common/src/types/auth.types';
import { CustomerService } from '../services/customer.service';
import { CustomerProfileResponseDto } from '../dto/customer-profile-response.dto';

@ApiTags('Customer Profile')
@Controller('customer')
@UseFilters(HttpExceptionFilter)
@ApiBearerAuth('bearerAuth')
export class CustomerProfileController {
  constructor(private readonly customerService: CustomerService) {}

  @Get('profile')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(TransformInterceptor)
  @ApiOperation({ summary: 'Get customer profile' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Customer profile retrieved successfully',
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Invalid or expired token',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Profile not found',
  })
  async getProfile(
    @Req() req: AuthenticatedRequest,
  ): Promise<CustomerProfileResponseDto> {
    // JwtAuthGuard already validated the token
    const keycloakUserId = req.user.sub;
    const authHeader = req.headers.authorization || '';

    return await this.customerService.getProfile(keycloakUserId, authHeader);
  }

  @Patch('profile')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(TransformInterceptor)
  @ApiOperation({ summary: 'Update customer profile' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Profile updated successfully',
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Invalid or expired token',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Customer not found',
  })
  async updateProfile(
    @Req() req: AuthenticatedRequest,
    @Body()
    dto: { email?: string; fullName?: string; profileImageUrl?: string },
  ) {
    const userId = req.user.sub;
    return await this.customerService.updateProfile(userId, dto);
  }
}
