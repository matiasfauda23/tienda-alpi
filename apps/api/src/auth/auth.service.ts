import { randomUUID } from 'node:crypto';
import { Injectable, ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';
import { verificarContrasena } from '../comun/seguridad/contrasenas';
import { hashearToken, sonIguales } from '../comun/seguridad/hash';
import { AdministradoresRepository } from './administradores.repository';
import { DURACION_REFRESH_SEGUNDOS, MAXIMO_SESIONES_ACTIVAS } from './auth.constantes';
import { AdministradorAutenticado, DatosDeRefresh, ResultadoSesion } from './auth.tipos';
import { SesionesRepository } from './sesiones.repository';
import { TokensService } from './tokens.service';

/** Mensaje único para login fallido: no revela si el email existe o no. */
const MENSAJE_LOGIN_INVALIDO = 'Email o contraseña incorrectos.';
const MENSAJE_SESION_INVALIDA = 'La sesión no es válida. Iniciá sesión de nuevo.';

/** Cuántas veces se intenta renovar si otra renovación de la misma sesión se adelanta. */
const MAXIMO_INTENTOS_ROTACION = 3;

/** Calcula cuándo vence una sesión que se usa ahora. */
function calcularVencimiento(): Date {
  return new Date(Date.now() + DURACION_REFRESH_SEGUNDOS * 1000);
}

/** Inicia, renueva y cierra las sesiones del panel (una por dispositivo). */
@Injectable()
export class AuthService {
  constructor(
    private readonly administradores: AdministradoresRepository,
    private readonly sesiones: SesionesRepository,
    private readonly tokens: TokensService,
  ) {}

  /** Verifica email y contraseña; si son correctos, abre una sesión y reemplaza la que tenía ese navegador. */
  async iniciarSesion(email: string, contrasena: string, refreshPrevio?: string): Promise<ResultadoSesion> {
    const encontrado = await this.administradores.buscarPorEmail(email);
    const contrasenaValida = await verificarContrasena(encontrado?.hashContrasena ?? null, contrasena);

    if (!encontrado || !contrasenaValida) {
      throw new UnauthorizedException(MENSAJE_LOGIN_INVALIDO);
    }

    await this.cerrarSesion(refreshPrevio);
    const administrador: AdministradorAutenticado = { id: encontrado.id, email: encontrado.email };
    const resultado = await this.abrirSesion(administrador);
    await this.administradores.registrarIngreso(administrador.id);
    return resultado;
  }

  /** Cambia un refresh token por un par nuevo (rotación). Si se reutiliza uno viejo, cierra esa sesión. */
  async refrescarSesion(tokenRefresh: string | undefined): Promise<ResultadoSesion> {
    if (!tokenRefresh) {
      throw new UnauthorizedException('No hay una sesión activa.');
    }

    const datos = await this.tokens.verificarRefresh(tokenRefresh);
    for (let intento = 0; intento < MAXIMO_INTENTOS_ROTACION; intento++) {
      const resultado = await this.rotarSesion(datos.sesionId, hashearToken(tokenRefresh));
      if (resultado) return resultado;
    }
    // La sesión sigue siendo válida: no se responde 401 para que el panel reintente en lugar de ir al login
    throw new ServiceUnavailableException('No se pudo renovar la sesión. Probá de nuevo.');
  }

  /** Cierra la sesión de este dispositivo; las demás siguen abiertas. */
  async cerrarSesion(tokenRefresh: string | undefined): Promise<void> {
    const datos = await this.leerRefresh(tokenRefresh);
    if (datos) await this.sesiones.eliminar(datos.sesionId);
  }

  /** Guarda una sesión nueva (con el hash del refresh, nunca el token real) y borra las que sobran. */
  private async abrirSesion(administrador: AdministradorAutenticado): Promise<ResultadoSesion> {
    const id = randomUUID();
    const tokens = await this.tokens.generarPar(administrador, id);
    await this.sesiones.crear({
      id,
      administradorId: administrador.id,
      hashRefresh: hashearToken(tokens.refresh),
      venceEn: calcularVencimiento(),
    });
    await this.sesiones.limpiar(administrador.id, MAXIMO_SESIONES_ACTIVAS, new Date());
    return { administrador, tokens };
  }

  /**
   * Renueva la sesión si el token es el vigente o el inmediatamente anterior. El anterior se acepta porque
   * la respuesta con el nuevo pudo perderse por un corte de red; deja de valer en cuanto se usa el nuevo.
   * Devuelve null si otra renovación simultánea se adelantó (hay que volver a leer la sesión).
   */
  private async rotarSesion(sesionId: string, hashPresentado: string): Promise<ResultadoSesion | null> {
    const sesion = await this.sesiones.buscar(sesionId);
    if (!sesion || sesion.venceEn <= new Date()) {
      throw new UnauthorizedException(MENSAJE_SESION_INVALIDA);
    }

    const hashesAceptados = [sesion.hashRefresh, sesion.hashRefreshAnterior ?? ''];
    if (!hashesAceptados.some((hash) => sonIguales(hash, hashPresentado))) {
      // Un refresh bien firmado pero más viejo ya fue usado: puede ser un robo, se cierra esta sesión
      await this.sesiones.eliminar(sesion.id);
      throw new UnauthorizedException(MENSAJE_SESION_INVALIDA);
    }

    const tokens = await this.tokens.generarPar(sesion.administrador, sesion.id);
    const rotada = await this.sesiones.rotar(sesion.id, sesion.hashRefresh, {
      hashRefresh: hashearToken(tokens.refresh),
      hashRefreshAnterior: hashPresentado,
      venceEn: calcularVencimiento(),
    });
    return rotada ? { administrador: sesion.administrador, tokens } : null;
  }

  /** Lee los datos de un refresh token; devuelve null si no hay o ya no sirve (no hay sesión que cerrar). */
  private async leerRefresh(tokenRefresh: string | undefined): Promise<DatosDeRefresh | null> {
    if (!tokenRefresh) return null;
    try {
      return await this.tokens.verificarRefresh(tokenRefresh);
    } catch {
      return null;
    }
  }
}
