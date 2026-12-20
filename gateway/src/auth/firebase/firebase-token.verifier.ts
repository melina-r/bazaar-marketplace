import { Injectable } from '@nestjs/common';
import { isRole } from '../roles';
import type { TokenVerifier, VerifiedUser } from '../token-verifier.interface';
import { getFirebaseAuth } from './firebase-admin';

@Injectable()
export class FirebaseTokenVerifier implements TokenVerifier {
  async verifyIdToken(idToken: string): Promise<VerifiedUser> {
    const auth = getFirebaseAuth();
    const decoded = await auth.verifyIdToken(idToken);
    const roleFromToken = isRole(decoded.role) ? decoded.role : undefined;

    // If the ID token doesn't include the custom claim yet (e.g. stale token),
    // fall back to fetching the user record and reading its customClaims.
    let role = roleFromToken;
    if (!role) {
      try {
        const user = await auth.getUser(decoded.uid);
        const claimRole = (user.customClaims as { role?: unknown } | undefined)?.role;
        role = isRole(claimRole) ? claimRole : undefined;
      } catch {
        // Ignore and proceed without role; downstream can enforce via RolesGuard if needed.
      }
    }

    return {
      uid: decoded.uid,
      email: decoded.email,
      role,
    };
  }
}
