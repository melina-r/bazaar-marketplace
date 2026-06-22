import { Controller, Get, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import { SingleSellerTransactionsCountResponseDto } from './dto';
import { OrdersClient } from './orders.client';

@ApiTags('Seller Transactions')
@Controller('api/sellers')
export class PublicSellerTransactionsController {
  constructor(private readonly orders: OrdersClient) {}

  @Get(':seller_id/transactions-count')
  @ApiOperation({ summary: 'Cantidad de transacciones reales de un vendedor (público)' })
  @ApiParam({ name: 'seller_id', type: String })
  @ApiOkResponse({ type: SingleSellerTransactionsCountResponseDto })
  getSellerTransactionsCount(@Param('seller_id') seller_id: string) {
    return this.orders.getSellerTransactionsCount(seller_id);
  }
}
