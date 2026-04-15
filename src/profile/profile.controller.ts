import { Body, Controller, Get, Inject, Put, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { FirebaseAuthGuard } from '../auth/firebase/firebase-auth.guard';
import { PROFILE_CLIENT, type ProfileClient } from './profile-client.interface';

/**
 * Valida Firebase (guard) y delega al microservicio de profiles.
 */
@ApiTags('profile')
@ApiBearerAuth('firebase')
@Controller('api/v1/profile')
@UseGuards(FirebaseAuthGuard)
export class ProfileController {
  constructor(@Inject(PROFILE_CLIENT) private readonly profile: ProfileClient) {}

  @Get()
  @ApiOperation({ summary: 'Get my profile' })
  getMyProfile() {
    return this.profile.forwardGetMyProfile();
  }

  @Put()
  @ApiOperation({ summary: 'Update my profile' })
  putMyProfile(@Body() body: unknown) {
    return this.profile.forwardPutMyProfile(body);
  }
}
