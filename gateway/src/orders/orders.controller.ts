import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiTags,
  ApiUnauthorizedResponse,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import { FirebaseAuthGuard } from '../auth/firebase/firebase-auth.guard';
import { ApiOrdersIdentityHeaders } from '../auth/orders-identity-headers.swagger';
import { ProfileResolverGuard } from '../profiles/profile-resolver.guard';
import type { RequestWithProfile } from '../profiles/request-with-profile';
import { OrdersClient } from './orders.client';
import {
  CheckoutRequestDto,
  CheckoutResponseDto,
  ErrorResponseDto,
  OrderDetailResponseDto,
  OrderHistoryResponseDto,
  OrdersListResponseDto,
  OrderStatus,
  RequestPaymentLinkRequestDto,
} from './dto';

@ApiTags('Orders')
@ApiBearerAuth('firebase')
@Controller('api/orders')
@UseGuards(FirebaseAuthGuard, ProfileResolverGuard)
@ApiUnauthorizedResponse({ description: 'User profile not found or blocked' })
export class OrdersController {
  constructor(private readonly orders: OrdersClient) {}

  @Post('checkout')
  @ApiOrdersIdentityHeaders()
  @ApiOperation({ summary: 'Iniciar checkout del carrito del usuario autenticado (comprador)' })
  @ApiBody({ type: CheckoutRequestDto })
  @ApiOkResponse({ type: CheckoutResponseDto })
  @ApiUnprocessableEntityResponse({
    description: 'Validation error (upstream)',
    type: ErrorResponseDto,
  })
  createCheckout(@Req() req: RequestWithProfile, @Body() body: CheckoutRequestDto) {
    return this.orders.createCheckout(req.user.uid, req.profileId, req.user.role, body);
  }

  @Post(':order_id/checkout')
  @ApiOrdersIdentityHeaders()
  @ApiOperation({ summary: 'Reintenta el pago de una orden pendiente (comprador)' })
  @ApiParam({ name: 'order_id', type: Number })
  @ApiBody({ type: RequestPaymentLinkRequestDto })
  @ApiOkResponse({ type: CheckoutResponseDto })
  @ApiUnprocessableEntityResponse({
    description: 'Validation error (upstream)',
    type: ErrorResponseDto,
  })
  requestPaymentForOrder(
    @Req() req: RequestWithProfile,
    @Param('order_id', ParseIntPipe) order_id: number,
    @Body() body: RequestPaymentLinkRequestDto,
  ) {
    return this.orders.requestPaymentForOrder(
      req.user.uid,
      req.profileId,
      req.user.role,
      order_id,
      body,
    );
  }

  @Get('me')
  @ApiOrdersIdentityHeaders()
  @ApiOperation({ summary: 'Listar mis órdenes (comprador)' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'pageSize', required: false, type: Number })
  @ApiQuery({ name: 'status', required: false, enum: OrderStatus })
  @ApiOkResponse({ type: OrdersListResponseDto })
  listMyOrders(
    @Req() req: RequestWithProfile,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
    @Query('status') status?: string,
  ) {
    const pageNum = page !== undefined ? Number.parseInt(page, 10) : undefined;
    const pageSizeNum = pageSize !== undefined ? Number.parseInt(pageSize, 10) : undefined;
    return this.orders.listMyOrders(req.user.uid, req.profileId, req.user.role, {
      page: Number.isFinite(pageNum) ? pageNum : undefined,
      pageSize: Number.isFinite(pageSizeNum) ? pageSizeNum : undefined,
      status,
    });
  }

  @Get(':order_id')
  @ApiOrdersIdentityHeaders()
  @ApiOperation({ summary: 'Detalle de una orden (comprador)' })
  @ApiParam({ name: 'order_id', type: Number })
  @ApiOkResponse({ type: OrderDetailResponseDto })
  @ApiUnprocessableEntityResponse({
    description: 'Order not found',
    type: ErrorResponseDto,
  })
  getOrderById(@Req() req: RequestWithProfile, @Param('order_id', ParseIntPipe) order_id: number) {
    return this.orders.getOrderById(req.user.uid, req.profileId, req.user.role, order_id);
  }

  @Get(':order_id/history')
  @ApiOrdersIdentityHeaders()
  @ApiOperation({ summary: 'Historial de estados de una orden (comprador)' })
  @ApiParam({ name: 'order_id', type: Number })
  @ApiOkResponse({ type: OrderHistoryResponseDto })
  @ApiUnprocessableEntityResponse({
    description: 'Order not found',
    type: ErrorResponseDto,
  })
  getOrderHistory(
    @Req() req: RequestWithProfile,
    @Param('order_id', ParseIntPipe) order_id: number,
  ) {
    return this.orders.getOrderHistory(req.user.uid, req.profileId, req.user.role, order_id);
  }
}
