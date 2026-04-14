import { Body, Controller, Get, Put, Req, UseGuards } from '@nestjs/common';
import { FirebaseAuthGuard } from '../auth/firebase/firebase-auth.guard';
import type { RequestWithUser } from '../auth/request-with-user';

/**
 * Stub temporal: solo valida Firebase (guard) y responde OK.
 * Cuando exista el microservicio de perfil, inyectar PROFILE_CLIENT y delegar:
 *
 *   constructor(@Inject(PROFILE_CLIENT) private readonly profile: ProfileClient) {}
 *
 *   @Get() getMyProfile(@Req() req: RequestWithUser) {
 *     return this.profile.forwardGetMyProfile(req.headers.authorization ?? '');
 *   }
 *
 *   @Put() putMyProfile(@Req() req: RequestWithUser, @Body() body: unknown) {
 *     return this.profile.forwardPutMyProfile(req.headers.authorization ?? '', body);
 *   }
 */
@Controller('api/v1/profile')
@UseGuards(FirebaseAuthGuard)
export class ProfileController {
  @Get()
  getMyProfile(@Req() req: RequestWithUser) {
    return {
      ok: true,
      user: { uid: req.user!.uid, email: req.user?.email },
    };
  }

  @Put()
  putMyProfile(@Req() req: RequestWithUser, @Body() body: unknown) {
    return {
      ok: true,
      user: { uid: req.user!.uid, email: req.user?.email },
      body,
    };
  }
}
