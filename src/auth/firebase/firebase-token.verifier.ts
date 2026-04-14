import { Injectable } from '@nestjs/common';
import * as admin from 'firebase-admin';
import type { TokenVerifier, VerifiedUser } from '../token-verifier.interface';

@Injectable()
export class FirebaseTokenVerifier implements TokenVerifier {
  async verifyIdToken(idToken: string): Promise<VerifiedUser> {
    if (admin.apps.length === 0) {
      admin.initializeApp();
    }
    const decoded = await admin.auth().verifyIdToken(idToken);
    return {
      uid: decoded.uid,
      email: decoded.email,
    };
  }
}
