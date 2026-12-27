import { Injectable } from '@nestjs/common';
import { PrismaService } from '../base-de-datos/prisma.service';

/** Resultado del chequeo liviano: si la API responde, está viva. */
export interface EstadoApi {
  estado: 'ok';
}

/** Resultado del chequeo de salud que incluye la base de datos. */
export interface EstadoSalud {
  estado: 'ok' | 'error';
  baseDeDatos: 'ok' | 'error';
  fecha: string;
}

/** Comprueba que la API y la base de datos estén funcionando. */
@Injectable()
export class SaludService {
  constructor(private readonly prisma: PrismaService) {}

  /** Informa que la API está viva, sin tocar la base ni ningún servicio externo. */
  obtenerEstado(): EstadoApi {
    return { estado: 'ok' };
  }

  /** Arma el estado general de la API a partir del chequeo de la base. */
  async obtenerEstadoDeLaBase(): Promise<EstadoSalud> {
    const baseDeDatos = await this.verificarBaseDeDatos();
    return { estado: baseDeDatos, baseDeDatos, fecha: new Date().toISOString() };
  }

  /** Ejecuta una consulta mínima: devuelve 'ok' si la base responde o 'error' si falla. */
  private async verificarBaseDeDatos(): Promise<'ok' | 'error'> {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return 'ok';
    } catch {
      return 'error';
    }
  }
}
