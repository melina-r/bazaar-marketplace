import { Global, Module } from '@nestjs/common';
import { FirebaseAuthGuard } from './firebase/firebase-auth.guard';
import { FirebaseTokenVerifier } from './firebase/firebase-token.verifier';
import { RolesGuard } from './roles.guard';
import { TOKEN_VERIFIER } from './token-verifier.interface';

@Global()
@Module({
  providers: [
    FirebaseTokenVerifier,
    FirebaseAuthGuard,
    RolesGuard,
    {
      provide: TOKEN_VERIFIER,
      useExisting: FirebaseTokenVerifier,
    },
  ],
  exports: [TOKEN_VERIFIER, FirebaseTokenVerifier, FirebaseAuthGuard, RolesGuard],
})
export class AuthModule {}
