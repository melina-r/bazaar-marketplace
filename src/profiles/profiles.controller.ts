import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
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
  ApiTags,
  ApiUnauthorizedResponse,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import { FirebaseAuthGuard } from '../auth/firebase/firebase-auth.guard';
import { getFirebaseAuth } from '../auth/firebase/firebase-admin';
import { ROLE } from '../auth/roles';
import { ApiIdentityHeaders } from '../auth/identity-headers.swagger';
import type { RequestWithUser } from '../auth/request-with-user';
import {
  CreateUserProfileRequestDto,
  ErrorResponseDto,
  SingleUserProfileResponseDto,
  UpdateUserProfileMultipartRequestDto,
  UpdateUserProfileRequestDto,
} from './dto';
import type { ProfileMultipartUploadedFile } from './profile-upload.types';
import { ProfileResolverGuard } from './profile-resolver.guard';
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
  @UseGuards(ProfileResolverGuard)
  @ApiIdentityHeaders()
  @ApiOperation({ summary: 'Retrieve a user profile by ID' })
  @ApiParam({ name: 'user_profile_id', type: Number })
  @ApiOkResponse({ type: SingleUserProfileResponseDto })
  @ApiNotFoundResponse({ description: 'User profile not found', type: ErrorResponseDto })
  @ApiUnauthorizedResponse({
    description: 'Caller profile not found or blocked',
    type: ErrorResponseDto,
  })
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

  @Get('user-profiles/:user_profile_id/username')
  @UseGuards(ProfileResolverGuard)
  @ApiIdentityHeaders()
  @ApiOperation({ summary: 'Retrieve the username of a user profile by ID' })
  @ApiParam({ name: 'user_profile_id', type: Number })
  @ApiOkResponse({ schema: { type: 'object', properties: { username: { type: 'string' } } } })
  @ApiNotFoundResponse({ description: 'User profile not found', type: ErrorResponseDto })
  @ApiUnauthorizedResponse({
    description: 'Caller profile not found or blocked',
    type: ErrorResponseDto,
  })
  @ApiUnprocessableEntityResponse({
    description: 'Validation error (upstream)',
    type: ErrorResponseDto,
  })
  getUsernameByProfileId(
    @Req() req: RequestWithUser,
    @Param('user_profile_id', ParseIntPipe) user_profile_id: number,
  ) {
    return this.profiles.getUsernameByProfileId(req.user!.uid, req.user!.role, user_profile_id);
  }

  @Put('user-profiles/:user_profile_id')
  @UseGuards(ProfileResolverGuard)
  @ApiIdentityHeaders()
  @ApiOperation({ summary: 'Update a user profile by ID' })
  @ApiParam({ name: 'user_profile_id', type: Number })
  @ApiConsumes('multipart/form-data')
  @ApiBody({ type: UpdateUserProfileMultipartRequestDto })
  @ApiOkResponse({ type: SingleUserProfileResponseDto })
  @ApiUnauthorizedResponse({
    description: 'Caller profile not found or blocked',
    type: ErrorResponseDto,
  })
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
}
