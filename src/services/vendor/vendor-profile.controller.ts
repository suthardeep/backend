import {
  Controller,
  Get,
  Post,
  Body,
  Headers,
  BadRequestException,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { VendorProfileService } from './vendor-profile.service';
import { KeycloakService } from '../auth/keycloak.service';
import { CreateVendorProfileDto } from './dto/create-vendor-profile.dto';
import { CreateBusinessDetailsDto } from './dto/create-business-details.dto';
import { CreateLegalInfoDto } from './dto/create-legal-info.dto';

@ApiTags('Vendor Profile')
@Controller('api/v1/vendor')
export class VendorProfileController {
  constructor(
    private readonly vendorProfileService: VendorProfileService,
    private readonly keycloakService: KeycloakService,
  ) {}

  @Get('profile')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Get vendor profile with completion status (JWT Protected)',
  })
  async getVendorProfile(@Headers('authorization') authHeader: string) {
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new BadRequestException('Authorization header required');
    }

    const token = authHeader.substring(7);

    try {
      // Validate token and get user info
      const tokenPayload = await this.keycloakService.validateToken(token);

      // Get vendor profile with completion status
      const profile = await this.vendorProfileService.getVendorProfile(
        tokenPayload.sub,
      );

      return profile;
    } catch (error) {
      throw new BadRequestException('Invalid token or vendor not found');
    }
  }

  @Post('profile')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create vendor profile (JWT Protected)' })
  async createVendorProfile(
    @Headers('authorization') authHeader: string,
    @Body() dto: CreateVendorProfileDto,
  ) {
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new BadRequestException('Authorization header required');
    }

    const token = authHeader.substring(7);

    try {
      // Validate token and get user info
      const tokenPayload = await this.keycloakService.validateToken(token);

      // Create vendor profile
      const vendorProfile = await this.vendorProfileService.createVendorProfile(
        tokenPayload.sub,
        dto,
      );

      return vendorProfile;
    } catch (error) {
      throw new BadRequestException(
        'Failed to create vendor profile: ' + error.message,
      );
    }
  }

  @Post('business-details')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Add business details to vendor profile (Step 2) (JWT Protected)',
  })
  async createBusinessDetails(
    @Headers('authorization') authHeader: string,
    @Body() dto: CreateBusinessDetailsDto,
  ) {
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new BadRequestException('Authorization header required');
    }

    const token = authHeader.substring(7);

    try {
      // Validate token and get user info
      const tokenPayload = await this.keycloakService.validateToken(token);

      // Create business details
      const vendorProfile =
        await this.vendorProfileService.createBusinessDetails(
          tokenPayload.sub,
          dto,
        );

      return vendorProfile;
    } catch (error) {
      throw new BadRequestException(
        'Failed to create business details: ' + error.message,
      );
    }
  }

  @Post('legal-info')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Add legal information to vendor profile (Step 3) (JWT Protected)',
  })
  async createLegalInfo(
    @Headers('authorization') authHeader: string,
    @Body() dto: CreateLegalInfoDto,
  ) {
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new BadRequestException('Authorization header required');
    }

    const token = authHeader.substring(7);

    try {
      // Validate token and get user info
      const tokenPayload = await this.keycloakService.validateToken(token);

      // Create legal information
      const vendorProfile = await this.vendorProfileService.createLegalInfo(
        tokenPayload.sub,
        dto,
      );

      return vendorProfile;
    } catch (error) {
      throw new BadRequestException(
        'Failed to create legal information: ' + error.message,
      );
    }
  }
}
