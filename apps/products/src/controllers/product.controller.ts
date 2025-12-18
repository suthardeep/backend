import {
    Controller,
    Post,
    Patch,
    Get,
    Param,
    Body,
    Query,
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
    ApiQuery,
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

    // Specific routes MUST come before parameterized routes
    @Get('my-products')
    @Roles('vendor', 'admin')
    @HttpCode(HttpStatus.OK)
    @ApiOperation({
        summary: 'Get my products',
        description:
            'Get all products created by the authenticated user (vendor or admin). User ID is automatically resolved from JWT token.',
    })
    @ApiQuery({
        name: 'search',
        required: false,
        description: 'Search by product name or SKU',
    })
    @ApiQuery({
        name: 'status',
        required: false,
        enum: ['draft', 'active', 'inactive', 'under_review'],
        description: 'Filter by product status',
    })
    @ApiQuery({
        name: 'page',
        required: false,
        type: Number,
        description: 'Page number (default: 1)',
    })
    @ApiQuery({
        name: 'pageSize',
        required: false,
        type: Number,
        description: 'Items per page (default: 20, max: 100)',
    })
    @ApiResponse({
        status: 200,
        description: 'Products retrieved successfully',
        schema: {
            type: 'object',
            properties: {
                data: {
                    type: 'array',
                    items: {
                        type: 'object',
                        properties: {
                            id: { type: 'string', format: 'uuid' },
                            name: { type: 'string' },
                            sku: { type: 'string' },
                            status: { type: 'string' },
                            categoryId: { type: 'string', format: 'uuid' },
                            brandName: { type: 'string' },
                            createdAt: { type: 'string', format: 'date-time' },
                        },
                    },
                },
                meta: {
                    type: 'object',
                    properties: {
                        currentPage: { type: 'number' },
                        pageSize: { type: 'number' },
                        totalPages: { type: 'number' },
                        totalRows: { type: 'number' },
                    },
                },
            },
        },
    })
    async getMyProducts(
        @Request() req: AuthenticatedRequest,
        @Query('search') search?: string,
        @Query('status') status?: string,
        @Query('page') page?: number,
        @Query('pageSize') pageSize?: number,
    ) {
        const userId = req.user.sub;
        const userType = req.user.type as 'vendor' | 'admin';

        const result = await this.productService.getMyProducts({
            userId,
            userType,
            search,
            status,
            page,
            pageSize,
        });

        return {
            success: true,
            data: result.data,
            meta: result.meta,
        };
    }

    @Get(':id')
    @Roles('vendor', 'admin')
    @HttpCode(HttpStatus.OK)
    @ApiOperation({
        summary: 'Get product by ID',
        description:
            'Get detailed product information by ID. Only the product owner (vendor/admin) can view the product.',
    })
    @ApiResponse({
        status: 200,
        description: 'Product retrieved successfully',
    })
    @ApiResponse({
        status: 404,
        description: 'Product not found',
    })
    @ApiResponse({
        status: 403,
        description: 'Forbidden - You do not have access to this product',
    })
    async getProductById(
        @Param('id') id: string,
        @Request() req: AuthenticatedRequest,
    ) {
        const userId = req.user.sub;
        const product = await this.productService.getProductById(id, userId);

        return {
            success: true,
            data: product,
        };
    }
}
