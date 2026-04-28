import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  Logger,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { getFirebaseAuth } from './firebase/firebase-admin';
import type { RequestWithUser } from './request-with-user';
import type { Role } from './roles';
import { ROLES_METADATA_KEY } from './roles.decorator';

@Injectable()
export class RolesGuard implements CanActivate {
  private readonly logger = new Logger(RolesGuard.name);

  constructor(private readonly reflector: Reflector) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const required = this.reflector.getAllAndOverride<Role[] | undefined>(ROLES_METADATA_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!required || required.length === 0) {
      return true;
    }

    const req = context.switchToHttp().getRequest<RequestWithUser>();
    const user = req.user;
    if (!user) {
      throw new ForbiddenException('Authenticated user not found in request');
    }

    if (user.role && required.includes(user.role)) {
      return true;
    }

    try {
      await getFirebaseAuth().revokeRefreshTokens(user.uid);
    } catch (err) {
      this.logger.warn(`Failed to revoke refresh tokens for ${user.uid}: ${String(err)}`);
    }
    throw new ForbiddenException('Insufficient role; session revoked');
  }
}
