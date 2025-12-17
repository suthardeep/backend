import {
    Controller,
    Post,
    Patch,
    Param,
    Body,
    UseGuards,
    Request,
    HttpCode,
    HttpStatus,
} from '@nestjs/common';
import {
    ApiTags,
    ApiOperation,
    ApiResponse,
    ApiBearerAuth,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../../common/src/guards/jwt-auth.guard';
import { VendorGuard } from '../../../../common/src/guards/vendor.guard';
import { ProductService } from '../services/product.service';
import { CreateProductDto } from '../dto/create-product.dto';
import { UpdateBasicDetailsDto } from '../dto/update-basic-details.dto';
import { AuthenticatedRequest } from '../../../../common/src/types/auth.types';

/**
 * Vendor-facing product endpoints
 */
@ApiTags('Vendor - Products')
@ApiBearerAuth('bearerAuth')
@Controller('vendor/products')
@UseGuards(JwtAuthGuard, VendorGuard)
export class ProductVendorController {
    constructor(private readonly productService: ProductService) { }

    @Post('draft')
    @HttpCode(HttpStatus.CREATED)
    @ApiOperation({
        summary: 'Create product draft (Step 1)',
        description: 'Create a new product in draft status',
    })
    @ApiResponse({
        status: 201,
        description: 'Product created successfully',
    })
    @ApiResponse({
        status: 400,
        description: 'Invalid input data',
    })
    @ApiResponse({
        status: 409,
        description: 'Product with this SKU already exists',
    })
    async createProductDraft(
        @Body() dto: CreateProductDto,
        @Request() req: AuthenticatedRequest,
    ) {
        const vendorId = req.user.sub;
        const product = await this.productService.createProduct(
            dto,
            vendorId,
            'vendor',
        );

        return {
            success: true,
            data: product,
            message: 'Product draft created successfully',
        };
    }

    @Patch(':id/basic-details')
    @HttpCode(HttpStatus.OK)
    @ApiOperation({
        summary: 'Update basic details (Step 2)',
        description:
            'Update product description, media, manufacturer details, and tax info',
    })
    @ApiResponse({
        status: 200,
        description: 'Basic details updated successfully',
    })
    @ApiResponse({
        status: 404,
        description: 'Product not found',
    })
    async updateBasicDetails(
        @Param('id') id: string,
        @Body() dto: UpdateBasicDetailsDto,
        @Request() req: AuthenticatedRequest,
    ) {
        const vendorId = req.user.sub;
        const product = await this.productService.updateBasicDetails(
            id,
            dto,
            vendorId,
        );

        return {
            success: true,
            data: product,
            message: 'Basic details updated successfully',
        };
    }
}
