import { Injectable } from '@nestjs/common';
import { PrismaService } from '../base-de-datos/prisma.service';

/** Acceso a la tabla de administradores del panel. */
@Injectable()
export class AdministradoresRepository {
  constructor(private readonly prisma: PrismaService) {}

  /** Busca un administrador por email, con el hash de su contraseña (solo para verificarla). */
  buscarPorEmail(email: string) {
    return this.prisma.administrador.findUnique({
      where: { email },
      select: { id: true, email: true, hashContrasena: true },
    });
  }

  /** Registra la fecha del último inicio de sesión. */
  async registrarIngreso(id: string): Promise<void> {
    await this.prisma.administrador.update({ where: { id }, data: { ultimoIngresoEn: new Date() } });
  }
}
