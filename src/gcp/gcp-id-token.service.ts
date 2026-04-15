import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { type AuthClient, Compute, GoogleAuth } from 'google-auth-library';
import { resolveCloudRunAudience } from './cloud-run-audience';

type IdTokenClientInstance = Awaited<ReturnType<GoogleAuth<AuthClient>['getIdTokenClient']>>;

function isGoogleMetadataWorkload(): boolean {
  // Cloud Run / Cloud Run jobs: ID token debe ser de la SA del runtime (metadata), no de un JSON vía GOOGLE_APPLICATION_CREDENTIALS (p. ej. Firebase Admin).
  return Boolean(process.env.K_SERVICE || process.env.CLOUD_RUN_JOB);
}

/**
 * Obtiene y reutiliza un cliente de ID token.
 * En Cloud Run usa la identidad del metadata server (`default` = SA del servicio), aunque exista `GOOGLE_APPLICATION_CREDENTIALS` para Firebase.
 * Fuera de GCP sigue usando ADC habitual (incl. archivo de credenciales locales).
 */
@Injectable()
export class GcpIdTokenService {
  private readonly audience: string;
  private readonly googleAuth: GoogleAuth<AuthClient>;
  private idTokenClientPromise?: Promise<IdTokenClientInstance>;

  constructor(config: ConfigService) {
    const upstream = config.getOrThrow<string>('UPSTREAM_URL');
    const explicit = config.get<string>('CLOUDRUN_AUDIENCE');
    this.audience = resolveCloudRunAudience(upstream, explicit);
    this.googleAuth = isGoogleMetadataWorkload()
      ? new GoogleAuth({ authClient: new Compute({ serviceAccountEmail: 'default' }) })
      : new GoogleAuth();
  }

  /** Valor completo del header, p. ej. `Bearer eyJ...`. */
  async getAuthorizationHeader(): Promise<string> {
    const client = await this.getIdTokenClient();
    const headers = (await client.getRequestHeaders(this.audience)) as Record<
      string,
      string | undefined
    >;
    const value = headers.Authorization ?? headers.authorization;
    if (!value) {
      throw new Error('No se pudo obtener Authorization del IdTokenClient');
    }
    return value;
  }

  private getIdTokenClient(): Promise<IdTokenClientInstance> {
    if (!this.idTokenClientPromise) {
      this.idTokenClientPromise = this.googleAuth.getIdTokenClient(this.audience);
    }
    return this.idTokenClientPromise;
  }
}
