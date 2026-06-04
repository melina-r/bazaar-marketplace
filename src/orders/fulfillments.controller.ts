import { Body, Controller, Get, Param, ParseIntPipe, Put, Req, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import { FirebaseAuthGuard } from '../auth/firebase/firebase-auth.guard';
import { ApiOrdersIdentityHeaders } from '../auth/orders-identity-headers.swagger';
import { ProfileResolverGuard } from '../profiles/profile-resolver.guard';
import type { RequestWithProfile } from '../profiles/request-with-profile';
import { OrdersClient } from './orders.client';
import { ErrorResponseDto, FulfillmentDetailResponseDto, ShipFulfillmentRequestDto } from './dto';

@ApiTags('Fulfillments')
@ApiBearerAuth('firebase')
@Controller('api/fulfillments')
@UseGuards(FirebaseAuthGuard, ProfileResolverGuard)
@ApiUnauthorizedResponse({ description: 'User profile not found or blocked' })
export class FulfillmentsController {
  constructor(private readonly orders: OrdersClient) {}

  @Get(':fulfillment_id')
  @ApiOrdersIdentityHeaders()
  @ApiOperation({ summary: 'Detalle de un fulfillment (vendedor)' })
  @ApiParam({ name: 'fulfillment_id', type: Number })
  @ApiOkResponse({ type: FulfillmentDetailResponseDto })
  @ApiUnprocessableEntityResponse({
    description: 'Fulfillment not found',
    type: ErrorResponseDto,
  })
  getFulfillment(
    @Req() req: RequestWithProfile,
    @Param('fulfillment_id', ParseIntPipe) fulfillment_id: number,
  ) {
    return this.orders.getFulfillment(req.user.uid, req.profileId, req.user.role, fulfillment_id);
  }

  @Put(':fulfillment_id/prepare')
  @ApiOrdersIdentityHeaders()
  @ApiOperation({ summary: 'Avanzar fulfillment a PREPARING (vendedor)' })
  @ApiParam({ name: 'fulfillment_id', type: Number })
  @ApiOkResponse({ type: FulfillmentDetailResponseDto })
  @ApiUnprocessableEntityResponse({
    description: 'Invalid state transition (upstream)',
    type: ErrorResponseDto,
  })
  prepareFulfillment(
    @Req() req: RequestWithProfile,
    @Param('fulfillment_id', ParseIntPipe) fulfillment_id: number,
  ) {
    return this.orders.prepareFulfillment(
      req.user.uid,
      req.profileId,
      req.user.role,
      fulfillment_id,
    );
  }

  @Put(':fulfillment_id/ship')
  @ApiOrdersIdentityHeaders()
  @ApiOperation({ summary: 'Avanzar fulfillment a SHIPPED (vendedor)' })
  @ApiParam({ name: 'fulfillment_id', type: Number })
  @ApiBody({ type: ShipFulfillmentRequestDto })
  @ApiOkResponse({ type: FulfillmentDetailResponseDto })
  @ApiUnprocessableEntityResponse({
    description: 'Invalid state transition (upstream)',
    type: ErrorResponseDto,
  })
  shipFulfillment(
    @Req() req: RequestWithProfile,
    @Param('fulfillment_id', ParseIntPipe) fulfillment_id: number,
    @Body() body: ShipFulfillmentRequestDto,
  ) {
    return this.orders.shipFulfillment(
      req.user.uid,
      req.profileId,
      req.user.role,
      fulfillment_id,
      body,
    );
  }

  @Put(':fulfillment_id/confirm-delivery')
  @ApiOrdersIdentityHeaders()
  @ApiOperation({ summary: 'Confirmar entrega del fulfillment (comprador)' })
  @ApiParam({ name: 'fulfillment_id', type: Number })
  @ApiOkResponse({ type: FulfillmentDetailResponseDto })
  @ApiUnprocessableEntityResponse({
    description: 'Invalid state transition (upstream)',
    type: ErrorResponseDto,
  })
  confirmFulfillmentDelivery(
    @Req() req: RequestWithProfile,
    @Param('fulfillment_id', ParseIntPipe) fulfillment_id: number,
  ) {
    return this.orders.confirmFulfillmentDelivery(
      req.user.uid,
      req.profileId,
      req.user.role,
      fulfillment_id,
    );
  }
}
