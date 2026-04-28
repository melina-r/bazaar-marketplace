import { Injectable } from '@nestjs/common';
import { isRole } from '../roles';
import type { TokenVerifier, VerifiedUser } from '../token-verifier.interface';
import { getFirebaseAuth } from './firebase-admin';

@Injectable()
export class FirebaseTokenVerifier implements TokenVerifier {
  async verifyIdToken(idToken: string): Promise<VerifiedUser> {
    const decoded = await getFirebaseAuth().verifyIdToken(idToken);
    return {
      uid: decoded.uid,
      email: decoded.email,
      role: isRole(decoded.role) ? decoded.role : undefined,
    };
  }
}
