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
import { JwtAuthGuard, RolesGuard, Roles } from '../../../../common/src';
import { ProductService } from '../services/product.service';
import { CreateProductDto } from '../dto/create-product.dto';
import { UpdateBasicDetailsDto } from '../dto/update-basic-details.dto';
import { AuthenticatedRequest } from '../../../../common/src/types/auth.types';

/**
 * Product endpoints (accessible by both vendors and admins)
 */
@ApiTags('Products')
@ApiBearerAuth('bearerAuth')
@Controller('products')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ProductController {
    constructor(private readonly productService: ProductService) { }

    @Post('draft')
    @Roles('vendor', 'admin')
    @HttpCode(HttpStatus.CREATED)
    @ApiOperation({
        summary: 'Create product draft (Step 1)',
        description: 'Create a new product in draft status (vendor or admin)',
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
        const userId = req.user.sub;
        const userType = req.user.type as 'vendor' | 'admin';

        const product = await this.productService.createProduct(
            dto,
            userId,
            userType,
        );

        return {
            success: true,
            data: product,
            message: 'Product draft created successfully',
        };
    }

    @Patch(':id/basic-details')
    @Roles('vendor', 'admin')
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
        const userId = req.user.sub;
        const product = await this.productService.updateBasicDetails(
            id,
            dto,
            userId,
        );

        return {
            success: true,
            data: product,
            message: 'Basic details updated successfully',
        };
    }
}
