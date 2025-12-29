import {
  Controller,
  Post,
  Get,
  Patch,
  Delete,
  Body,
  Param,
  Req,
  HttpStatus,
  UseFilters,
  UseInterceptors,
  UseGuards,
  Query,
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
import { CartService } from '../services/cart.service';
import { AddToCartDto } from '../dto/add-to-cart.dto';
import { UpdateCartItemDto } from '../dto/update-cart-item.dto';
import { CartResponseDto } from '../dto/cart-response.dto';

@ApiTags('Cart')
@Controller('cart')
@UseFilters(HttpExceptionFilter)
@UseInterceptors(TransformInterceptor)
export class CartController {
  constructor(private readonly cartService: CartService) {}

  @Post('items')
  @ApiOperation({
    summary: 'Add item to cart (supports both authenticated and guest users)',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Item added to cart successfully',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Product not found',
  })
  async addToCart(
    @Req() req: AuthenticatedRequest,
    @Body() dto: AddToCartDto,
  ): Promise<CartResponseDto> {
    const userId = req.user?.sub;
    return this.cartService.addToCart(userId, dto);
  }

  @Patch('items/:id')
  @ApiOperation({ summary: 'Update cart item quantity' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Cart item updated successfully',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Cart item not found',
  })
  async updateCartItem(
    @Req() req: AuthenticatedRequest,
    @Param('id') itemId: string,
    @Body() dto: UpdateCartItemDto,
    @Query('sessionId') sessionId?: string,
  ): Promise<CartResponseDto> {
    const userId = req.user?.sub;
    return this.cartService.updateCartItem(userId, itemId, dto, sessionId);
  }

  @Delete('items/:id')
  @ApiOperation({ summary: 'Remove item from cart' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Item removed from cart successfully',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Cart item not found',
  })
  async removeCartItem(
    @Req() req: AuthenticatedRequest,
    @Param('id') itemId: string,
    @Query('sessionId') sessionId?: string,
  ): Promise<CartResponseDto> {
    const userId = req.user?.sub;
    return this.cartService.removeCartItem(userId, itemId, sessionId);
  }

  @Get()
  @ApiOperation({ summary: 'Get cart with real-time prices' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Cart retrieved successfully',
  })
  async getCart(
    @Req() req: AuthenticatedRequest,
    @Query('sessionId') sessionId?: string,
  ): Promise<CartResponseDto> {
    const userId = req.user?.sub;
    return this.cartService.getCart(userId, sessionId);
  }

  @Delete()
  @ApiOperation({ summary: 'Clear cart' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Cart cleared successfully',
  })
  async clearCart(
    @Req() req: AuthenticatedRequest,
    @Query('sessionId') sessionId?: string,
  ): Promise<{ message: string }> {
    const userId = req.user?.sub;
    await this.cartService.clearCart(userId, sessionId);
    return { message: 'Cart cleared successfully' };
  }

  @Post('migrate')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('bearerAuth')
  @ApiOperation({ summary: 'Migrate guest cart to authenticated user' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Guest cart migrated successfully',
  })
  async migrateGuestCart(
    @Req() req: AuthenticatedRequest,
    @Body('sessionId') sessionId: string,
  ): Promise<{ message: string }> {
    const userId = req.user.sub;
    await this.cartService.migrateGuestCart(sessionId, userId);
    return { message: 'Guest cart migrated successfully' };
  }
}
