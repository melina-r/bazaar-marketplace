import { Body, Controller, Delete, HttpCode, Param, Post, Req, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { FirebaseAuthGuard } from '../auth/firebase/firebase-auth.guard';
import { ProfileResolverGuard } from '../profiles/profile-resolver.guard';
import type { RequestWithProfile } from '../profiles/request-with-profile';
import { RegisterDeviceTokenRequestDto } from './dto';
import { NotificationsClient } from './notifications.client';

@ApiTags('Devices')
@ApiBearerAuth('firebase')
@Controller('api/devices')
@UseGuards(FirebaseAuthGuard, ProfileResolverGuard)
@ApiUnauthorizedResponse({ description: 'Token de Firebase inválido o expirado' })
@ApiForbiddenResponse({ description: 'Perfil no encontrado o bloqueado' })
export class DevicesController {
  constructor(private readonly notifications: NotificationsClient) {}

  @Post()
  @HttpCode(201)
  @ApiOperation({ summary: 'Register a push notification device token' })
  @ApiBody({ type: RegisterDeviceTokenRequestDto })
  @ApiCreatedResponse({ description: 'Device token registered' })
  registerDevice(@Req() req: RequestWithProfile, @Body() body: RegisterDeviceTokenRequestDto) {
    return this.notifications.registerDevice(req.profileId, body);
  }

  @Delete(':pushToken')
  @HttpCode(204)
  @ApiOperation({ summary: 'Unregister a push notification device token' })
  @ApiNoContentResponse({ description: 'Device token unregistered' })
  unregisterDevice(@Req() req: RequestWithProfile, @Param('pushToken') pushToken: string) {
    return this.notifications.unregisterDevice(req.profileId, pushToken);
  }
}
