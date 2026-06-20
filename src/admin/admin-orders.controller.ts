import {
  Controller,
  Get,
  Param,
  ParseEnumPipe,
  ParseIntPipe,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { FirebaseAuthGuard } from '../auth/firebase/firebase-auth.guard';
import { ApiOrdersIdentityHeaders } from '../auth/orders-identity-headers.swagger';
import { ROLE } from '../auth/roles';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { OrdersClient } from '../orders/orders.client';
import {
  ErrorResponseDto,
  MetricsInterval,
  OrderDetailResponseDto,
  OrderHistoryResponseDto,
  OrderMetricsResponseDto,
  OrdersListResponseDto,
  OrderStatus,
  TopSellingProductsResponseDto,
} from '../orders/dto';
import {
  ProfileResolverGuard,
  SUPERADMIN_SYNTHETIC_PROFILE_ID,
} from '../profiles/profile-resolver.guard';
import type { RequestWithProfile } from '../profiles/request-with-profile';

/** Los admin sí tienen fila real en bazaar-profiles; solo los superadmin usan el sintético. */
function resolveAdminProfileId(req: RequestWithProfile): number {
  return req.user.role === ROLE.SUPERADMIN ? SUPERADMIN_SYNTHETIC_PROFILE_ID : req.profileId;
}

@ApiTags('Admin — Orders')
@ApiBearerAuth('firebase')
@Controller('api/admin')
@UseGuards(FirebaseAuthGuard, RolesGuard, ProfileResolverGuard)
@Roles(ROLE.ADMIN, ROLE.SUPERADMIN)
export class AdminOrdersController {
  constructor(private readonly orders: OrdersClient) {}

  @Get('orders')
  @ApiOrdersIdentityHeaders()
  @ApiOperation({ summary: 'Lista todas las órdenes del sistema (admin, paginado + filtro)' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'pageSize', required: false, type: Number })
  @ApiQuery({ name: 'status', required: false, enum: OrderStatus })
  @ApiQuery({ name: 'orderId', required: false, type: String })
  @ApiOkResponse({ type: OrdersListResponseDto })
  @ApiForbiddenResponse({ description: 'Sin rol admin' })
  adminListOrders(
    @Req() req: RequestWithProfile,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
    @Query('status') status?: string,
    @Query('orderId') orderId?: string,
  ): Promise<OrdersListResponseDto> {
    const pageNum = page !== undefined ? Number.parseInt(page, 10) : undefined;
    const pageSizeNum = pageSize !== undefined ? Number.parseInt(pageSize, 10) : undefined;
    return this.orders.adminListOrders(req.user.uid, resolveAdminProfileId(req), req.user.role, {
      page: Number.isFinite(pageNum) ? pageNum : undefined,
      pageSize: Number.isFinite(pageSizeNum) ? pageSizeNum : undefined,
      status,
      orderId,
    });
  }

  @Get('metrics/orders')
  @ApiOrdersIdentityHeaders()
  @ApiOperation({
    summary: 'Métricas de órdenes: total, distribución por estado y evolución (admin)',
  })
  @ApiQuery({
    name: 'startDate',
    required: true,
    description: 'Inicio del rango (ISO 8601).',
    example: '2026-01-01T00:00:00.000Z',
  })
  @ApiQuery({
    name: 'endDate',
    required: true,
    description: 'Fin del rango (ISO 8601).',
    example: '2026-12-31T23:59:59.999Z',
  })
  @ApiQuery({ name: 'interval', required: true, enum: MetricsInterval })
  @ApiOkResponse({ type: OrderMetricsResponseDto })
  @ApiBadRequestResponse({
    description: 'Parámetros inválidos (rango de fechas o interval).',
    type: ErrorResponseDto,
  })
  @ApiForbiddenResponse({ description: 'Sin rol admin' })
  getOrderMetrics(
    @Req() req: RequestWithProfile,
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
    @Query('interval', new ParseEnumPipe(MetricsInterval)) interval: MetricsInterval,
  ): Promise<OrderMetricsResponseDto> {
    return this.orders.getOrderMetrics(req.user.uid, resolveAdminProfileId(req), req.user.role, {
      startDate,
      endDate,
      interval,
    });
  }

  @Get('metrics/top-products')
  @ApiOrdersIdentityHeaders()
  @ApiOperation({
    summary: 'Ranking de productos más vendidos por cantidad, paginado (admin)',
  })
  @ApiQuery({
    name: 'startDate',
    required: true,
    description: 'Inicio del rango (ISO 8601).',
    example: '2026-01-01T00:00:00.000Z',
  })
  @ApiQuery({
    name: 'endDate',
    required: true,
    description: 'Fin del rango (ISO 8601).',
    example: '2026-12-31T23:59:59.999Z',
  })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'pageSize', required: false, type: Number })
  @ApiOkResponse({ type: TopSellingProductsResponseDto })
  @ApiBadRequestResponse({
    description: 'Parámetros inválidos (rango de fechas o paginado).',
    type: ErrorResponseDto,
  })
  @ApiForbiddenResponse({ description: 'Sin rol admin' })
  getTopSellingProducts(
    @Req() req: RequestWithProfile,
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ): Promise<TopSellingProductsResponseDto> {
    const pageNum = page !== undefined ? Number.parseInt(page, 10) : undefined;
    const pageSizeNum = pageSize !== undefined ? Number.parseInt(pageSize, 10) : undefined;
    return this.orders.getTopSellingProducts(
      req.user.uid,
      resolveAdminProfileId(req),
      req.user.role,
      {
        startDate,
        endDate,
        page: Number.isFinite(pageNum) ? pageNum : undefined,
        pageSize: Number.isFinite(pageSizeNum) ? pageSizeNum : undefined,
      },
    );
  }

  @Get('orders/:order_id/history')
  @ApiOrdersIdentityHeaders()
  @ApiOperation({ summary: 'Historial de transiciones de una orden (admin)' })
  @ApiParam({ name: 'order_id', type: Number })
  @ApiOkResponse({ type: OrderHistoryResponseDto })
  @ApiForbiddenResponse({ description: 'Sin rol admin' })
  adminGetOrderHistory(
    @Req() req: RequestWithProfile,
    @Param('order_id', ParseIntPipe) order_id: number,
  ): Promise<OrderHistoryResponseDto> {
    return this.orders.adminGetOrderHistory(
      req.user.uid,
      resolveAdminProfileId(req),
      req.user.role,
      order_id,
    );
  }

  @Get('orders/:order_id')
  @ApiOrdersIdentityHeaders()
  @ApiOperation({ summary: 'Detalle de una orden por ID (admin)' })
  @ApiParam({ name: 'order_id', type: Number })
  @ApiOkResponse({ type: OrderDetailResponseDto })
  @ApiNotFoundResponse({
    description: 'Order not found',
    type: ErrorResponseDto,
  })
  @ApiForbiddenResponse({ description: 'Sin rol admin' })
  adminGetOrderById(
    @Req() req: RequestWithProfile,
    @Param('order_id', ParseIntPipe) order_id: number,
  ): Promise<OrderDetailResponseDto> {
    return this.orders.adminGetOrderById(
      req.user.uid,
      resolveAdminProfileId(req),
      req.user.role,
      order_id,
    );
  }
}
