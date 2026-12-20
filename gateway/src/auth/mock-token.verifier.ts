import { Injectable } from '@nestjs/common';
import type { TokenVerifier, VerifiedUser } from './token-verifier.interface';

/**
 * Verificador de prueba: configurá `verifyIdToken` con `jest.fn()` o asigná implementación.
 */
@Injectable()
export class MockTokenVerifier implements TokenVerifier {
  verifyIdToken = jest.fn<Promise<VerifiedUser>, [string]>();
}
