import { Body, Controller, Get, Param, ParseIntPipe, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { FirebaseAuthGuard } from '../auth/firebase/firebase-auth.guard';
import type { RequestWithUser } from '../auth/request-with-user';
import type { CreateUserProfileRequestDto } from './dto';
import { ProfilesClient } from './profiles.client';

@ApiTags('User Profile')
@ApiBearerAuth('firebase')
@Controller('api')
@UseGuards(FirebaseAuthGuard)
export class ProfilesController {
  constructor(private readonly profiles: ProfilesClient) {}

  @Post('user-profiles')
  @ApiOperation({ summary: 'Create a new user profile' })
  createUserProfile(@Req() req: RequestWithUser, @Body() body: CreateUserProfileRequestDto) {
    return this.profiles.createUserProfile(req.user!.uid, body);
  }

  @Get('user-profiles/me')
  @ApiOperation({ summary: 'Retrieve my user profile' })
  getMyUserProfile(@Req() req: RequestWithUser) {
    return this.profiles.getMyUserProfile(req.user!.uid);
  }

  @Get('user-profiles/:user_profile_id')
  @ApiOperation({ summary: 'Retrieve a user profile by ID' })
  getUserProfileById(@Param('user_profile_id', ParseIntPipe) user_profile_id: number) {
    return this.profiles.getUserProfileById(user_profile_id);
  }
}
