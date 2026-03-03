import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  UseGuards,
  Request,
} from '@nestjs/common';
import { CartService } from './cart.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('cart')
@UseGuards(JwtAuthGuard)
export class CartController {
  constructor(private readonly cartService: CartService) {}

  @Get()
  async getCart(@Request() req: any) {
    return this.cartService.getCart(req.user.id);
  }

  @Get('total')
  async getCartTotal(@Request() req: any) {
    return this.cartService.getCartTotal(req.user.id);
  }

  @Post('items')
  async addItem(
    @Request() req: any,
    @Body()
    body: {
      productId: string;
      productType: 'b2b' | 'b2c';
      quantity: number;
      unitPrice?: number;
    },
  ) {
    return this.cartService.addItem(
      req.user.id,
      body.productId,
      body.productType,
      body.quantity,
      body.unitPrice,
    );
  }

  @Put('items/:id')
  async updateQuantity(
    @Request() req: any,
    @Body() body: { quantity: number },
  ) {
    return this.cartService.updateQuantity(
      req.user.id,
      req.params.id,
      body.quantity,
    );
  }

  @Delete('items/:id')
  async removeItem(@Request() req: any) {
    return this.cartService.removeItem(req.user.id, req.params.id);
  }

  @Delete()
  async clearCart(@Request() req: any) {
    return this.cartService.clearCart(req.user.id);
  }
}
