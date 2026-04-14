import { Global, Module } from '@nestjs/common';
import { FirebaseAuthGuard } from './firebase/firebase-auth.guard';
import { FirebaseTokenVerifier } from './firebase/firebase-token.verifier';
import { TOKEN_VERIFIER } from './token-verifier.interface';

@Global()
@Module({
  providers: [
    FirebaseTokenVerifier,
    FirebaseAuthGuard,
    {
      provide: TOKEN_VERIFIER,
      useExisting: FirebaseTokenVerifier,
    },
  ],
  exports: [TOKEN_VERIFIER, FirebaseTokenVerifier, FirebaseAuthGuard],
})
export class AuthModule {}
