import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
  Inject,
} from '@nestjs/common';
import type { RequestWithUser } from '../request-with-user';
import type { TokenVerifier } from '../token-verifier.interface';
import { TOKEN_VERIFIER } from '../token-verifier.interface';

@Injectable()
export class FirebaseAuthGuard implements CanActivate {
  constructor(@Inject(TOKEN_VERIFIER) private readonly tokens: TokenVerifier) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<RequestWithUser>();
    const header = req.headers.authorization;
    if (!header?.startsWith('Bearer ')) {
      throw new UnauthorizedException('Missing or invalid Authorization header');
    }
    const idToken = header.slice('Bearer '.length).trim();
    if (!idToken) {
      throw new UnauthorizedException('Missing or invalid Authorization header');
    }
    try {
      req.user = await this.tokens.verifyIdToken(idToken);
      return true;
    } catch {
      throw new UnauthorizedException('Invalid or expired token');
    }
  }
}
