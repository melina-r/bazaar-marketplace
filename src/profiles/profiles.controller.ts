import {
  Body,
  Controller,
  DefaultValuePipe,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseEnumPipe,
  ParseIntPipe,
  Post,
  Put,
  Query,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConflictResponse,
  ApiConsumes,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiQuery,
  ApiTags,
  ApiUnauthorizedResponse,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import { FirebaseAuthGuard } from '../auth/firebase/firebase-auth.guard';
import { getFirebaseAuth } from '../auth/firebase/firebase-admin';
import { ROLE } from '../auth/roles';
import { ApiIdentityHeaders } from '../auth/identity-headers.swagger';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import type { RequestWithUser } from '../auth/request-with-user';
import {
  CreateUserProfileRequestDto,
  ErrorResponseDto,
  MetricsInterval,
  MultipleUserProfilesResponseDto,
  SingleUserProfileResponseDto,
  UpdateUserProfileMultipartRequestDto,
  UpdateUserProfileRequestDto,
  UserMetricsResponseDto,
} from './dto';
import type { ProfileMultipartUploadedFile } from './profile-upload.types';
import { ProfilesClient } from './profiles.client';

@ApiTags('User Profile')
@ApiBearerAuth('firebase')
@Controller('api')
@UseGuards(FirebaseAuthGuard)
export class ProfilesController {
  constructor(private readonly profiles: ProfilesClient) {}

  @Post('user-profiles')
  @ApiIdentityHeaders()
  @ApiOperation({ summary: 'Create a new user profile' })
  @ApiBody({ type: CreateUserProfileRequestDto })
  @ApiCreatedResponse({ type: SingleUserProfileResponseDto })
  @ApiConflictResponse({ description: 'User profile already exists', type: ErrorResponseDto })
  @ApiUnprocessableEntityResponse({
    description: 'Validation error (upstream)',
    type: ErrorResponseDto,
  })
  async createUserProfile(@Req() req: RequestWithUser, @Body() body: CreateUserProfileRequestDto) {
    const uid = req.user!.uid;
    const auth = getFirebaseAuth();
    const existing = await auth.getUser(uid);
    if (!existing.customClaims?.role) {
      await auth.setCustomUserClaims(uid, { role: ROLE.CUSTOMER });
    }
    // El role efectivo después de este paso es siempre customer (existente o recién asignado);
    // se lo pasamos al upstream para no depender del refresh del custom claim en el cliente.
    return this.profiles.createUserProfile(uid, ROLE.CUSTOMER, body);
  }

  @Get('user-profiles/me')
  @ApiIdentityHeaders()
  @ApiOperation({ summary: 'Retrieve the user profile of the authenticated user' })
  @ApiOkResponse({ type: SingleUserProfileResponseDto })
  @ApiUnauthorizedResponse({
    description: 'User profile not found or blocked',
    type: ErrorResponseDto,
  })
  @ApiUnprocessableEntityResponse({
    description: 'Validation error (upstream)',
    type: ErrorResponseDto,
  })
  getMyUserProfile(@Req() req: RequestWithUser) {
    return this.profiles.requireMyUserProfile(req.user!.uid, req.user!.role);
  }

  @Get('user-profiles/:user_profile_id')
  @ApiIdentityHeaders()
  @ApiOperation({ summary: 'Retrieve a user profile by ID' })
  @ApiParam({ name: 'user_profile_id', type: Number })
  @ApiOkResponse({ type: SingleUserProfileResponseDto })
  @ApiNotFoundResponse({ description: 'User profile not found', type: ErrorResponseDto })
  @ApiUnprocessableEntityResponse({
    description: 'Validation error (upstream)',
    type: ErrorResponseDto,
  })
  getUserProfileById(
    @Req() req: RequestWithUser,
    @Param('user_profile_id', ParseIntPipe) user_profile_id: number,
  ) {
    return this.profiles.getUserProfileById(req.user!.uid, req.user!.role, user_profile_id);
  }

  @Put('user-profiles/:user_profile_id')
  @ApiIdentityHeaders()
  @ApiOperation({ summary: 'Update a user profile by ID' })
  @ApiParam({ name: 'user_profile_id', type: Number })
  @ApiConsumes('multipart/form-data')
  @ApiBody({ type: UpdateUserProfileMultipartRequestDto })
  @ApiOkResponse({ type: SingleUserProfileResponseDto })
  @ApiUnprocessableEntityResponse({
    description: 'Validation error (upstream)',
    type: ErrorResponseDto,
  })
  @UseInterceptors(FileInterceptor('file'))
  updateUserProfileById(
    @Req() req: RequestWithUser,
    @Param('user_profile_id', ParseIntPipe) user_profile_id: number,
    @Body() body: UpdateUserProfileRequestDto,
    @UploadedFile() file: ProfileMultipartUploadedFile | undefined,
  ) {
    return this.profiles.updateUserProfileById(
      req.user!.uid,
      req.user!.role,
      user_profile_id,
      body,
      file,
    );
  }

  @Get('admin/user-profiles')
  @UseGuards(RolesGuard)
  @Roles(ROLE.ADMIN, ROLE.SUPERADMIN)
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

  @Post('admin/user-profiles/:user_profile_id/block')
  @UseGuards(RolesGuard)
  @Roles(ROLE.ADMIN, ROLE.SUPERADMIN)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiIdentityHeaders()
  @ApiOperation({ summary: 'Block a user profile (Admin only)' })
  @ApiParam({ name: 'user_profile_id', type: Number })
  @ApiNoContentResponse({ description: 'Perfil bloqueado' })
  @ApiUnprocessableEntityResponse({
    description: 'Validation error (upstream)',
    type: ErrorResponseDto,
  })
  async adminBlockUserProfile(
    @Req() req: RequestWithUser,
    @Param('user_profile_id', ParseIntPipe) user_profile_id: number,
  ): Promise<void> {
    await this.profiles.adminBlockUserProfile(req.user!.uid, req.user!.role, user_profile_id);
  }

  @Post('admin/user-profiles/:user_profile_id/activate')
  @UseGuards(RolesGuard)
  @Roles(ROLE.ADMIN, ROLE.SUPERADMIN)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiIdentityHeaders()
  @ApiOperation({ summary: 'Activate a user profile (Admin only)' })
  @ApiParam({ name: 'user_profile_id', type: Number })
  @ApiNoContentResponse({ description: 'Perfil activado' })
  @ApiUnprocessableEntityResponse({
    description: 'Validation error (upstream)',
    type: ErrorResponseDto,
  })
  async adminActivateUserProfile(
    @Req() req: RequestWithUser,
    @Param('user_profile_id', ParseIntPipe) user_profile_id: number,
  ): Promise<void> {
    await this.profiles.adminActivateUserProfile(req.user!.uid, req.user!.role, user_profile_id);
  }

  @Get('admin/metrics/users')
  @UseGuards(RolesGuard)
  @Roles(ROLE.ADMIN, ROLE.SUPERADMIN)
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
