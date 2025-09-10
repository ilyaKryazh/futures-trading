import {
  Body,
  Controller,
  Post,
  Put,
  Param,
  UseGuards,
  Request,
  Get,
} from '@nestjs/common';
import { AuthGuard } from '../auth/guards/auth.guard';
import { OpenOrderDto, UpdateOrderDto } from './dto/index';
import { OrdersService } from './orders.service';
import { Public } from '../auth';

interface AuthenticatedRequest extends Request {
  user: {
    sub: string;
    email: string;
    iat: number;
    exp: number;
  };
}

@Controller('orders')
@UseGuards(AuthGuard)
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Public()
  @Get('instruments')
  async getInstruments() {
    return await this.ordersService.getInstruments();
  }

  @Post('open')
  async openOrder(
    @Body() openOrderDto: OpenOrderDto,
    @Request() req: AuthenticatedRequest,
  ) {
    return await this.ordersService.openOrder(openOrderDto, req.user);
  }

  @Put(':id/close')
  async closeOrder(
    @Param('id') id: string,
    @Request() req: AuthenticatedRequest,
  ) {
    return await this.ordersService.closeOrder(id, req.user);
  }

  @Put(':id')
  async updateOrder(
    @Param('id') id: string,
    @Body() updateOrderDto: UpdateOrderDto,
    @Request() req: AuthenticatedRequest,
  ) {
    return await this.ordersService.updateOrder(id, updateOrderDto, req.user);
  }
}
