import { Injectable } from '@nestjs/common';
import { type AuthClient, Compute, GoogleAuth } from 'google-auth-library';

type IdTokenClientInstance = Awaited<ReturnType<GoogleAuth<AuthClient>['getIdTokenClient']>>;

function isGoogleMetadataWorkload(): boolean {
  // Cloud Run / Cloud Run jobs: ID token debe ser de la SA del runtime (metadata), no de un JSON vía GOOGLE_APPLICATION_CREDENTIALS (p. ej. Firebase Admin).
  return Boolean(process.env.K_SERVICE || process.env.CLOUD_RUN_JOB);
}

/**
 * Firma headers Authorization con ID tokens de Google para una audience dada.
 * En Cloud Run usa la identidad del metadata server (`default` = SA del servicio), aunque exista `GOOGLE_APPLICATION_CREDENTIALS` para Firebase.
 * Fuera de GCP usa ADC (incl. archivo de credenciales locales).
 */
@Injectable()
export class GcpIdTokenService {
  private readonly googleAuth: GoogleAuth<AuthClient>;
  private readonly clients = new Map<string, Promise<IdTokenClientInstance>>();

  constructor() {
    this.googleAuth = isGoogleMetadataWorkload()
      ? new GoogleAuth({ authClient: new Compute({ serviceAccountEmail: 'default' }) })
      : new GoogleAuth();
  }

  async getAuthorizationHeader(audience: string): Promise<string> {
    const client = await this.getIdTokenClient(audience);
    const headers = (await client.getRequestHeaders(audience)) as Record<
      string,
      string | undefined
    >;
    const value = headers.Authorization ?? headers.authorization;
    if (!value) {
      throw new Error('No se pudo obtener Authorization del IdTokenClient');
    }
    return value;
  }

  private getIdTokenClient(audience: string): Promise<IdTokenClientInstance> {
    let promise = this.clients.get(audience);
    if (!promise) {
      promise = this.googleAuth.getIdTokenClient(audience);
      this.clients.set(audience, promise);
    }
    return promise;
  }
}
