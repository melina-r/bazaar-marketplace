import { ApiProperty } from '@nestjs/swagger';

// ===== Requests =====

export class CheckoutRequestDto {
  @ApiProperty({ minLength: 1, description: 'Dirección de envío del comprador.' })
  shippingAddress!: string;

  @ApiProperty({
    description: 'URL de redirección tras pago exitoso (provista al checkout de Pagos).',
  })
  successUrl!: string;

  @ApiProperty({ description: 'URL de redirección tras cancelar el pago.' })
  cancelUrl!: string;
}

export class RequestPaymentLinkRequestDto {
  @ApiProperty({
    description: 'URL de redirección tras pago exitoso (provista al checkout de Pagos).',
  })
  successUrl!: string;

  @ApiProperty({ description: 'URL de redirección tras cancelar el pago.' })
  cancelUrl!: string;
}

export class ShipFulfillmentRequestDto {
  @ApiProperty({
    required: false,
    nullable: true,
    description: 'Código de seguimiento del envío (opcional).',
  })
  trackingCode?: string | null;
}

// ===== Responses =====

export class CheckoutResponseDto {
  @ApiProperty()
  orderId!: number;

  @ApiProperty({ description: 'Link de pago generado por el servicio de Pagos.' })
  paymentLink!: string;
}

export class OrderItemResponseDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  sellerId!: string;

  @ApiProperty()
  productId!: string;

  @ApiProperty()
  title!: string;

  @ApiProperty()
  quantity!: number;

  @ApiProperty({ type: Number })
  unitPrice!: number;
}

export class FulfillmentResponseDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  sellerId!: string;

  @ApiProperty({ description: 'Estado del fulfillment.' })
  status!: string;

  @ApiProperty({ required: false, nullable: true })
  trackingCode!: string | null;

  @ApiProperty({ format: 'date-time' })
  createdAt!: string;

  @ApiProperty({ format: 'date-time' })
  updatedAt!: string;
}

export class OrderSummaryResponseDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  buyerId!: string;

  @ApiProperty({ type: Number })
  totalAmount!: number;

  @ApiProperty({ description: 'Estado visible de la orden.' })
  status!: string;

  @ApiProperty({ format: 'date-time' })
  createdAt!: string;
}

export class PaginationResponseDto {
  @ApiProperty()
  page!: number;

  @ApiProperty()
  pageSize!: number;

  @ApiProperty()
  total!: number;

  @ApiProperty()
  totalPages!: number;

  @ApiProperty()
  hasMore!: boolean;
}

export class OrdersListResponseDto {
  @ApiProperty({ type: [OrderSummaryResponseDto] })
  data!: OrderSummaryResponseDto[];

  @ApiProperty({ type: PaginationResponseDto })
  pagination!: PaginationResponseDto;
}

export class OrderDetailResponseDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  buyerId!: string;

  @ApiProperty({ type: Number })
  totalAmount!: number;

  @ApiProperty()
  status!: string;

  @ApiProperty()
  shippingAddress!: string;

  @ApiProperty({ format: 'date-time' })
  createdAt!: string;

  @ApiProperty({ format: 'date-time' })
  updatedAt!: string;

  @ApiProperty({ type: [OrderItemResponseDto] })
  items!: OrderItemResponseDto[];

  @ApiProperty({ type: [FulfillmentResponseDto] })
  fulfillments!: FulfillmentResponseDto[];
}

export class FulfillmentDetailResponseDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  orderId!: number;

  @ApiProperty()
  sellerId!: string;

  @ApiProperty({ description: 'Estado del fulfillment.' })
  status!: string;

  @ApiProperty({ required: false, nullable: true })
  trackingCode!: string | null;

  @ApiProperty()
  shippingAddress!: string;

  @ApiProperty()
  buyerName!: string;

  @ApiProperty({ type: Number })
  totalAmount!: number;

  @ApiProperty({ type: [OrderItemResponseDto] })
  items!: OrderItemResponseDto[];

  @ApiProperty({ format: 'date-time' })
  createdAt!: string;

  @ApiProperty({ format: 'date-time' })
  updatedAt!: string;
}

// TODO: si llega a cambiar el sales a fullfillments probablemente esto cambie:

export class SaleSummaryResponseDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  orderId!: number;

  @ApiProperty()
  buyerId!: string;

  @ApiProperty({ description: 'Estado visible de la venta/fulfillment.' })
  status!: string;

  @ApiProperty({ required: false, nullable: true })
  trackingCode!: string | null;

  @ApiProperty()
  shippingAddress!: string;

  @ApiProperty({ type: Number })
  totalAmount!: number;

  @ApiProperty({ format: 'date-time' })
  createdAt!: string;

  @ApiProperty({ format: 'date-time' })
  updatedAt!: string;
}

export class SalesListResponseDto {
  @ApiProperty({ type: [SaleSummaryResponseDto] })
  data!: SaleSummaryResponseDto[];

  @ApiProperty({ type: PaginationResponseDto })
  pagination!: PaginationResponseDto;
}

export class SellerTransactionsCountResponseDto {
  @ApiProperty()
  sellerId!: string;

  @ApiProperty({ type: Number, description: 'Cantidad de transacciones reales del vendedor.' })
  transactionsCount!: number;
}

export class SingleSellerTransactionsCountResponseDto {
  @ApiProperty({ type: SellerTransactionsCountResponseDto })
  data!: SellerTransactionsCountResponseDto;
}

export class OrderHistoryEventResponseDto {
  @ApiProperty({ description: 'Nivel del evento (order / fulfillment).' })
  level!: string;

  @ApiProperty({ required: false, nullable: true })
  fromStatus!: string | null;

  @ApiProperty()
  toStatus!: string;

  @ApiProperty()
  actorType!: string;

  @ApiProperty({ required: false, nullable: true })
  actorId!: string | null;

  @ApiProperty({ format: 'date-time' })
  createdAt!: string;
}

export class OrderHistoryResponseDto {
  @ApiProperty({ type: [OrderHistoryEventResponseDto] })
  events!: OrderHistoryEventResponseDto[];
}

// ===== Status filters =====

export enum OrderStatus {
  PENDING = 'PENDING',
  CONFIRMED = 'CONFIRMED',
  REJECTED = 'REJECTED',
  CANCELLED = 'CANCELLED',
  REFUND_IN_PROGRESS = 'REFUND_IN_PROGRESS',
  REFUND_PROCESSED = 'REFUND_PROCESSED',
  DELIVERED = 'DELIVERED',
}

export enum FulfillmentStatus {
  CONFIRMED = 'CONFIRMED',
  PREPARING = 'PREPARING',
  SHIPPED = 'SHIPPED',
  DELIVERED = 'DELIVERED',
}

// ===== Metrics =====

export enum MetricsInterval {
  DAILY = 'daily',
  WEEKLY = 'weekly',
  MONTHLY = 'monthly',
  YEARLY = 'yearly',
}

export class OrderMetricsResponseDto {
  @ApiProperty({ description: 'Cantidad total de órdenes en el período.' })
  totalOrdersOverall!: number;

  @ApiProperty({
    type: 'object',
    additionalProperties: { type: 'number' },
    description: 'Distribución de órdenes por estado.',
  })
  ordersByStatus!: Record<string, number>;

  @ApiProperty({
    type: 'object',
    additionalProperties: { type: 'number' },
    description: 'Evolución de órdenes por clave de intervalo (día / semana / mes / año).',
  })
  ordersByInterval!: Record<string, number>;

  @ApiProperty({
    type: 'object',
    additionalProperties: { type: 'number' },
    description: 'Monto transaccionado por clave de intervalo (día / semana / mes / año).',
  })
  amountTransactedByInterval!: Record<string, number>;
}

export class ProductSalesEntryResponseDto {
  @ApiProperty()
  productId!: string;

  @ApiProperty()
  title!: string;

  @ApiProperty()
  unitsSold!: number;
}

export class TopSellingProductsResponseDto {
  @ApiProperty({ type: [ProductSalesEntryResponseDto] })
  data!: ProductSalesEntryResponseDto[];

  @ApiProperty({ type: PaginationResponseDto })
  pagination!: PaginationResponseDto;
}

export { ErrorResponseDto } from '../common/dto/error-response.dto';
