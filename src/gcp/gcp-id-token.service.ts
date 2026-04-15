import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GoogleAuth } from 'google-auth-library';
import { resolveCloudRunAudience } from './cloud-run-audience';

type IdTokenClientInstance = Awaited<ReturnType<GoogleAuth['getIdTokenClient']>>;

/**
 * Obtiene y reutiliza un cliente de ID token de ADC (metadata SA en Cloud Run/GCE, etc.).
 * El cliente de la librería cachea el ID token y lo renueva cuando expira.
 */
@Injectable()
export class GcpIdTokenService {
  private readonly audience: string;
  private readonly googleAuth = new GoogleAuth();
  private idTokenClientPromise?: Promise<IdTokenClientInstance>;

  constructor(config: ConfigService) {
    const upstream = config.getOrThrow<string>('UPSTREAM_URL');
    const explicit = config.get<string>('CLOUDRUN_AUDIENCE');
    this.audience = resolveCloudRunAudience(upstream, explicit);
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
