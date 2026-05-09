import { Controller, Get, Param, ParseEnumPipe, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { FirebaseAuthGuard } from '../auth/firebase/firebase-auth.guard';
import { ROLE } from '../auth/roles';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { UpstreamHealthService, UpstreamProbeService } from './upstream-health.service';

@ApiTags('Admin — Salud de microservicios')
@ApiBearerAuth('firebase')
@Controller('api/admin/health')
@SkipThrottle()
@UseGuards(FirebaseAuthGuard, RolesGuard)
@Roles(ROLE.ADMIN, ROLE.SUPERADMIN)
export class UpstreamHealthController {
  constructor(private readonly upstreamHealth: UpstreamHealthService) {}

  @Get(':service/livez')
  @ApiOperation({
    summary: 'Liveness del microservicio (proxy a GET /livez del upstream)',
    description:
      'Reenvía la petición al endpoint `/livez` del servicio indicado. Si el upstream no implementa el probe, se propagará el error (p. ej. 404).',
  })
  @ApiParam({ name: 'service', enum: UpstreamProbeService })
  @ApiOkResponse({ description: 'Cuerpo JSON devuelto por el microservicio' })
  @ApiForbiddenResponse({ description: 'Sin rol admin' })
  @ApiResponse({ status: 503, description: 'Falta la URL del upstream en configuración' })
  livez(
    @Param('service', new ParseEnumPipe(UpstreamProbeService)) service: UpstreamProbeService,
  ): Promise<unknown> {
    return this.upstreamHealth.probe(service, 'livez');
  }

  @Get(':service/readyz')
  @ApiOperation({
    summary: 'Readiness del microservicio (proxy a GET /readyz del upstream)',
    description:
      'Reenvía la petición al endpoint `/readyz` del servicio indicado. Si el upstream no implementa el probe, se propagará el error (p. ej. 404).',
  })
  @ApiParam({ name: 'service', enum: UpstreamProbeService })
  @ApiOkResponse({ description: 'Cuerpo JSON devuelto por el microservicio' })
  @ApiForbiddenResponse({ description: 'Sin rol admin' })
  @ApiResponse({ status: 503, description: 'Falta la URL del upstream en configuración' })
  readyz(
    @Param('service', new ParseEnumPipe(UpstreamProbeService)) service: UpstreamProbeService,
  ): Promise<unknown> {
    return this.upstreamHealth.probe(service, 'readyz');
  }
}
