import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConflictResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiCreatedResponse,
  ApiTags,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import { FirebaseAuthGuard } from '../auth/firebase/firebase-auth.guard';
import { getFirebaseAuth } from '../auth/firebase/firebase-admin';
import { ROLE } from '../auth/roles';
import type { RequestWithUser } from '../auth/request-with-user';
import {
  CreateUserProfileRequestDto,
  ErrorResponseDto,
  SingleUserProfileResponseDto,
  UpdateUserProfileRequestDto,
} from './dto';
import { ProfilesClient } from './profiles.client';

@ApiTags('User Profile')
@ApiBearerAuth('firebase')
@Controller('api')
@UseGuards(FirebaseAuthGuard)
export class ProfilesController {
  constructor(private readonly profiles: ProfilesClient) {}

  @Post('user-profiles')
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
  @ApiOperation({ summary: 'Retrieve my user profile' })
  @ApiOkResponse({ type: SingleUserProfileResponseDto })
  @ApiNotFoundResponse({ description: 'User profile not found', type: ErrorResponseDto })
  @ApiUnprocessableEntityResponse({
    description: 'Validation error (upstream)',
    type: ErrorResponseDto,
  })
  getMyUserProfile(@Req() req: RequestWithUser) {
    return this.profiles.getMyUserProfile(req.user!.uid, req.user!.role);
  }

  @Get('user-profiles/:user_profile_id')
  @ApiOperation({ summary: 'Retrieve a user profile by ID' })
  @ApiParam({ name: 'user_profile_id', type: Number })
  @ApiOkResponse({ type: SingleUserProfileResponseDto })
  @ApiNotFoundResponse({ description: 'User profile not found', type: ErrorResponseDto })
  @ApiUnprocessableEntityResponse({
    description: 'Validation error (upstream)',
    type: ErrorResponseDto,
  })
  getUserProfileById(@Param('user_profile_id', ParseIntPipe) user_profile_id: number) {
    return this.profiles.getUserProfileById(user_profile_id);
  }

  @Put('user-profiles/:user_profile_id')
  @ApiOperation({ summary: 'Update a user profile by ID' })
  @ApiParam({ name: 'user_profile_id', type: Number })
  @ApiBody({ type: UpdateUserProfileRequestDto })
  @ApiOkResponse({ type: SingleUserProfileResponseDto })
  @ApiUnprocessableEntityResponse({
    description: 'Validation error (upstream)',
    type: ErrorResponseDto,
  })
  updateUserProfileById(
    @Req() req: RequestWithUser,
    @Param('user_profile_id', ParseIntPipe) user_profile_id: number,
    @Body() body: UpdateUserProfileRequestDto,
  ) {
    return this.profiles.updateUserProfileById(
      req.user!.uid,
      req.user!.role,
      user_profile_id,
      body,
    );
  }
}
