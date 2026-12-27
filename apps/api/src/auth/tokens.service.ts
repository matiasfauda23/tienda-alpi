import { randomUUID } from 'node:crypto';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { DURACION_ACCESO_SEGUNDOS, DURACION_REFRESH_SEGUNDOS } from './auth.constantes';
import { AdministradorAutenticado, DatosDeRefresh, ParDeTokens, PayloadRefresh, PayloadToken } from './auth.tipos';

const MENSAJE_TOKEN_INVALIDO = 'La sesión expiró o no es válida.';

/** Firma y verifica los tokens JWT de la sesión. */
@Injectable()
export class TokensService {
  constructor(
    private readonly jwt: JwtService,
    private readonly configuracion: ConfigService,
  ) {}

  /** Genera un token de acceso y uno de refresh para la sesión de un administrador. */
  async generarPar(administrador: AdministradorAutenticado, sesionId: string): Promise<ParDeTokens> {
    const payload: PayloadToken = { sub: administrador.id, email: administrador.email };

    const [acceso, refresh] = await Promise.all([
      this.jwt.signAsync(payload, {
        secret: this.obtenerSecreto('JWT_SECRETO_ACCESO'),
        expiresIn: DURACION_ACCESO_SEGUNDOS,
      }),
      // El "jti" aleatorio hace que cada refresh token sea único, aunque se generen en el mismo segundo
      this.jwt.signAsync(
        { ...payload, sid: sesionId, jti: randomUUID() },
        { secret: this.obtenerSecreto('JWT_SECRETO_REFRESH'), expiresIn: DURACION_REFRESH_SEGUNDOS },
      ),
    ]);

    return { acceso, refresh };
  }

  /** Verifica un token de acceso; si es inválido o venció, responde 401. */
  async verificarAcceso(token: string): Promise<AdministradorAutenticado> {
    const payload = await this.verificar<PayloadToken>(token, 'JWT_SECRETO_ACCESO');
    return { id: payload.sub, email: payload.email };
  }

  /** Verifica un token de refresh; si es inválido, venció o no indica su sesión, responde 401. */
  async verificarRefresh(token: string): Promise<DatosDeRefresh> {
    const payload = await this.verificar<PayloadRefresh>(token, 'JWT_SECRETO_REFRESH');
    if (!payload.sid) throw new UnauthorizedException(MENSAJE_TOKEN_INVALIDO);
    return { id: payload.sub, email: payload.email, sesionId: payload.sid };
  }

  /** Comprueba la firma y la fecha de vencimiento de un token y devuelve sus datos. */
  private async verificar<T extends PayloadToken>(token: string, variableSecreto: string): Promise<T> {
    try {
      return await this.jwt.verifyAsync<T>(token, { secret: this.obtenerSecreto(variableSecreto) });
    } catch {
      throw new UnauthorizedException(MENSAJE_TOKEN_INVALIDO);
    }
  }

  /** Lee un secreto del entorno (la app no arranca si falta, ver validar-entorno.ts). */
  private obtenerSecreto(variable: string): string {
    return this.configuracion.getOrThrow<string>(variable);
  }
}
