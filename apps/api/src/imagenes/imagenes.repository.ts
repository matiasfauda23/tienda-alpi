import { Injectable } from '@nestjs/common';
import { PrismaService } from '../base-de-datos/prisma.service';
import type { DatosNuevaImagen, ImagenGuardada } from './imagen.tipos';

const CAMPOS_IMAGEN_GUARDADA = { id: true, productoId: true, publicId: true, esPrincipal: true } as const;

/** Acceso a la tabla de imágenes de productos. */
@Injectable()
export class ImagenesRepository {
  constructor(private readonly prisma: PrismaService) {}

  /** Cuenta las imágenes de un producto. */
  contar(productoId: string): Promise<number> {
    return this.prisma.imagenProducto.count({ where: { productoId } });
  }

  /** Busca una imagen por id, o null si no existe. */
  buscar(id: string): Promise<ImagenGuardada | null> {
    return this.prisma.imagenProducto.findUnique({ where: { id }, select: CAMPOS_IMAGEN_GUARDADA });
  }

  /** Devuelve los ids de las imágenes de un producto, en orden. */
  async listarIds(productoId: string): Promise<string[]> {
    const imagenes = await this.prisma.imagenProducto.findMany({
      where: { productoId },
      select: { id: true },
      orderBy: { orden: 'asc' },
    });
    return imagenes.map((imagen) => imagen.id);
  }

  /** Guarda una imagen nueva. */
  async crear(datos: DatosNuevaImagen): Promise<void> {
    await this.prisma.imagenProducto.create({ data: datos });
  }

  /** Cambia el texto alternativo de una imagen. */
  async actualizarTexto(id: string, textoAlternativo: string): Promise<void> {
    await this.prisma.imagenProducto.update({ where: { id }, data: { textoAlternativo } });
  }

  /** Marca una imagen como principal y desmarca las demás del producto, en una sola transacción. */
  async marcarPrincipal(productoId: string, id: string): Promise<void> {
    await this.prisma.$transaction([
      this.prisma.imagenProducto.updateMany({ where: { productoId }, data: { esPrincipal: false } }),
      this.prisma.imagenProducto.update({ where: { id }, data: { esPrincipal: true } }),
    ]);
  }

  /** Guarda el nuevo orden: la posición en la lista pasa a ser el orden de cada imagen. */
  async reordenar(ids: string[]): Promise<void> {
    await this.prisma.$transaction(
      ids.map((id, orden) => this.prisma.imagenProducto.update({ where: { id }, data: { orden } })),
    );
  }

  /** Borra una imagen de la base. */
  async eliminar(id: string): Promise<void> {
    await this.prisma.imagenProducto.delete({ where: { id } });
  }

  /** Marca como principal la primera imagen del producto, si queda alguna. */
  async marcarPrimeraComoPrincipal(productoId: string): Promise<void> {
    const primera = await this.prisma.imagenProducto.findFirst({ where: { productoId }, orderBy: { orden: 'asc' } });
    if (primera) await this.prisma.imagenProducto.update({ where: { id: primera.id }, data: { esPrincipal: true } });
  }
}
