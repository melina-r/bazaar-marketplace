import {
  Controller,
  DefaultValuePipe,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseEnumPipe,
  ParseIntPipe,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiTags,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import { FirebaseAuthGuard } from '../auth/firebase/firebase-auth.guard';
import { ApiIdentityHeaders } from '../auth/identity-headers.swagger';
import type { RequestWithUser } from '../auth/request-with-user';
import { ROLE } from '../auth/roles';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import {
  ErrorResponseDto,
  MetricsInterval,
  MultipleUserProfilesResponseDto,
  UserMetricsResponseDto,
} from '../profiles/dto';
import { ProfileIdentityCache } from '../profiles/profile-identity.cache';
import { ProfilesClient } from '../profiles/profiles.client';

@ApiTags('Admin — Profiles')
@ApiBearerAuth('firebase')
@Controller('api/admin')
@UseGuards(FirebaseAuthGuard, RolesGuard)
@Roles(ROLE.ADMIN, ROLE.SUPERADMIN)
export class AdminProfilesController {
  constructor(
    private readonly profiles: ProfilesClient,
    private readonly profileCache: ProfileIdentityCache,
  ) {}

  @Get('user-profiles')
  @ApiIdentityHeaders()
  @ApiOperation({ summary: 'Get a paginated list of user profiles (Admin only)' })
  @ApiQuery({
    name: 'page',
    required: false,
    type: Number,
    minimum: 1,
    example: 1,
    description: 'Índice de página (base 1).',
  })
  @ApiQuery({
    name: 'pageSize',
    required: false,
    type: Number,
    minimum: 1,
    maximum: 50,
    example: 20,
    description: 'Tamaño de página. Páginas totales ≈ ceil(count / pageSize).',
  })
  @ApiQuery({
    name: 'name',
    required: false,
    type: String,
    description: 'Filtro por nombre (según el upstream).',
  })
  @ApiQuery({
    name: 'email',
    required: false,
    type: String,
    description: 'Filtro por email.',
  })
  @ApiOkResponse({ type: MultipleUserProfilesResponseDto })
  @ApiUnprocessableEntityResponse({
    description: 'Validation error (upstream)',
    type: ErrorResponseDto,
  })
  @ApiForbiddenResponse({ description: 'Sin rol admin' })
  adminGetUserProfiles(
    @Req() req: RequestWithUser,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('pageSize', new DefaultValuePipe(20), ParseIntPipe) pageSize: number,
    @Query('name') name?: string,
    @Query('email') email?: string,
  ): Promise<MultipleUserProfilesResponseDto> {
    const clampedPage = page >= 1 ? page : 1;
    const clampedPageSize = pageSize >= 1 && pageSize <= 50 ? pageSize : 20;
    return this.profiles.adminGetUserProfiles(
      req.user!.uid,
      req.user!.role,
      clampedPage,
      clampedPageSize,
      { name, email },
    );
  }

  @Post('user-profiles/:user_profile_id/block')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiIdentityHeaders()
  @ApiOperation({ summary: 'Block a user profile (Admin only)' })
  @ApiParam({ name: 'user_profile_id', type: Number })
  @ApiNoContentResponse({ description: 'Perfil bloqueado' })
  @ApiUnprocessableEntityResponse({
    description: 'Validation error (upstream)',
    type: ErrorResponseDto,
  })
  @ApiForbiddenResponse({ description: 'Sin rol admin' })
  async adminBlockUserProfile(
    @Req() req: RequestWithUser,
    @Param('user_profile_id', ParseIntPipe) user_profile_id: number,
  ): Promise<void> {
    await this.profiles.adminBlockUserProfile(req.user!.uid, req.user!.role, user_profile_id);
    await this.profileCache.evictByProfileId(user_profile_id);
  }

  @Post('user-profiles/:user_profile_id/activate')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiIdentityHeaders()
  @ApiOperation({ summary: 'Activate a user profile (Admin only)' })
  @ApiParam({ name: 'user_profile_id', type: Number })
  @ApiNoContentResponse({ description: 'Perfil activado' })
  @ApiUnprocessableEntityResponse({
    description: 'Validation error (upstream)',
    type: ErrorResponseDto,
  })
  @ApiForbiddenResponse({ description: 'Sin rol admin' })
  async adminActivateUserProfile(
    @Req() req: RequestWithUser,
    @Param('user_profile_id', ParseIntPipe) user_profile_id: number,
  ): Promise<void> {
    await this.profiles.adminActivateUserProfile(req.user!.uid, req.user!.role, user_profile_id);
    await this.profileCache.evictByProfileId(user_profile_id);
  }

  @Get('metrics/users')
  @ApiIdentityHeaders()
  @ApiOperation({ summary: 'Métricas de usuarios agregadas por intervalo (Admin only)' })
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
  @ApiOkResponse({ type: UserMetricsResponseDto })
  @ApiUnprocessableEntityResponse({
    description: 'Validation error (upstream)',
    type: ErrorResponseDto,
  })
  @ApiForbiddenResponse({ description: 'Sin rol admin' })
  adminGetUserMetrics(
    @Req() req: RequestWithUser,
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
    @Query('interval', new ParseEnumPipe(MetricsInterval)) interval: MetricsInterval,
  ): Promise<UserMetricsResponseDto> {
    return this.profiles.adminGetUserMetrics(req.user!.uid, req.user!.role, {
      startDate,
      endDate,
      interval,
    });
  }
}
