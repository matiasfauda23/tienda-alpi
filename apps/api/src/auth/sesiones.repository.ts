import { Injectable } from '@nestjs/common';
import { PrismaService } from '../base-de-datos/prisma.service';
import type { DatosDeRotacion, NuevaSesion } from './auth.tipos';

/** Acceso a la tabla de sesiones del panel (una fila por dispositivo). */
@Injectable()
export class SesionesRepository {
  constructor(private readonly prisma: PrismaService) {}

  /** Guarda una sesión nueva. */
  async crear(sesion: NuevaSesion): Promise<void> {
    await this.prisma.sesionAdmin.create({ data: sesion });
  }

  /** Busca una sesión con los datos públicos de su administrador. */
  buscar(id: string) {
    return this.prisma.sesionAdmin.findUnique({
      where: { id },
      select: {
        id: true,
        administradorId: true,
        hashRefresh: true,
        hashRefreshAnterior: true,
        venceEn: true,
        administrador: { select: { id: true, email: true } },
      },
    });
  }

  /** Cambia los hashes solo si el vigente sigue siendo el que se leyó; devuelve false si otra renovación se adelantó. */
  async rotar(id: string, hashLeido: string, datos: DatosDeRotacion): Promise<boolean> {
    const { count } = await this.prisma.sesionAdmin.updateMany({
      where: { id, hashRefresh: hashLeido },
      data: { ...datos, ultimoUsoEn: new Date() },
    });
    return count === 1;
  }

  /** Borra una sesión; si ya no existe, no hace nada. */
  async eliminar(id: string): Promise<void> {
    await this.prisma.sesionAdmin.deleteMany({ where: { id } });
  }

  /** Borra las sesiones vencidas y las que superan el máximo, empezando por las que llevan más tiempo sin uso. */
  async limpiar(administradorId: string, maximo: number, ahora: Date): Promise<void> {
    const sobrantes = await this.prisma.sesionAdmin.findMany({
      where: { administradorId, venceEn: { gt: ahora } },
      orderBy: { ultimoUsoEn: 'desc' },
      skip: maximo,
      select: { id: true },
    });
    await this.prisma.sesionAdmin.deleteMany({
      where: {
        administradorId,
        OR: [{ venceEn: { lte: ahora } }, { id: { in: sobrantes.map((sesion) => sesion.id) } }],
      },
    });
  }
}
