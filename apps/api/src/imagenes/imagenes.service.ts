import { BadRequestException, ConflictException, Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import type { ProductoDetalle } from '../productos/producto.tipos';
import { ProductosService } from '../productos/productos.service';
import { ALMACEN_IMAGENES, type AlmacenImagenes } from './almacen-imagenes';
import type { ArchivoImagen, ImagenGuardada } from './imagen.tipos';
import { ImagenesRepository } from './imagenes.repository';
import { validarArchivoImagen } from './validar-imagen';
import type { ActualizarImagenDto } from './dto/actualizar-imagen.dto';
import type { SubirImagenDto } from './dto/subir-imagen.dto';

export const MAXIMO_IMAGENES_POR_PRODUCTO = 10;

/** Reglas de negocio de las fotos de productos. */
@Injectable()
export class ImagenesService {
  private readonly logger = new Logger(ImagenesService.name);

  constructor(
    private readonly repositorio: ImagenesRepository,
    private readonly productos: ProductosService,
    @Inject(ALMACEN_IMAGENES) private readonly almacen: AlmacenImagenes,
  ) {}

  /**
   * Valida y sube una foto; la primera del producto queda como principal. Si el panel reintenta con un id que ya
   * se guardó (se cortó la señal antes de recibir la respuesta), devuelve el producto sin subirla otra vez.
   */
  async agregar(
    productoId: string,
    archivo: ArchivoImagen | undefined,
    { id, textoAlternativo = '' }: SubirImagenDto = {},
  ): Promise<ProductoDetalle> {
    const producto = await this.productos.obtenerParaAdmin(productoId);
    validarArchivoImagen(archivo);
    if (await this.buscarYaGuardada(productoId, id)) return producto;
    const cantidad = await this.repositorio.contar(productoId);
    if (cantidad >= MAXIMO_IMAGENES_POR_PRODUCTO) {
      throw new BadRequestException(`Un producto puede tener hasta ${MAXIMO_IMAGENES_POR_PRODUCTO} fotos.`);
    }

    const subida = await this.almacen.subir((archivo as ArchivoImagen).buffer, `tienda-alpi/productos/${productoId}`);
    try {
      await this.repositorio.crear({ ...subida, id, productoId, textoAlternativo, orden: cantidad, esPrincipal: cantidad === 0 });
    } catch (error) {
      // Si otro intento con el mismo id llegó antes, la foto ya está: la clave primaria impidió repetirla
      const guardada = await this.buscarYaGuardada(productoId, id).catch(() => null);
      // La copia que no quedó en la base se borra de Cloudinary para no dejar fotos huérfanas
      if (guardada?.publicId !== subida.publicId) await this.borrarDelAlmacen(subida.publicId);
      if (!guardada) throw error;
    }
    return this.productos.obtenerParaAdmin(productoId);
  }

  /** Cambia el texto alternativo o marca la foto como principal. */
  async actualizar(productoId: string, imagenId: string, dto: ActualizarImagenDto): Promise<ProductoDetalle> {
    await this.buscarDelProducto(productoId, imagenId);
    if (dto.textoAlternativo !== undefined) await this.repositorio.actualizarTexto(imagenId, dto.textoAlternativo);
    if (dto.esPrincipal) await this.repositorio.marcarPrincipal(productoId, imagenId);
    return this.productos.obtenerParaAdmin(productoId);
  }

  /** Reordena las fotos: la lista tiene que traer exactamente las fotos del producto. */
  async ordenar(productoId: string, ids: string[]): Promise<ProductoDetalle> {
    await this.productos.obtenerParaAdmin(productoId);
    const actuales = await this.repositorio.listarIds(productoId);
    const mismasFotos = ids.length === actuales.length && ids.every((id) => actuales.includes(id));
    if (!mismasFotos) throw new BadRequestException('La lista no coincide con las fotos del producto.');
    await this.repositorio.reordenar(ids);
    return this.productos.obtenerParaAdmin(productoId);
  }

  /** Borra la foto de la base y después de Cloudinary; si era la principal, pasa a serlo la siguiente. */
  async eliminar(productoId: string, imagenId: string): Promise<ProductoDetalle> {
    const imagen = await this.buscarDelProducto(productoId, imagenId);
    await this.repositorio.eliminar(imagenId);
    if (imagen.esPrincipal) await this.repositorio.marcarPrimeraComoPrincipal(productoId);
    await this.borrarDelAlmacen(imagen.publicId);
    return this.productos.obtenerParaAdmin(productoId);
  }

  /** Busca una foto por el id que mandó el panel; null si no mandó ninguno o todavía no se guardó. */
  private async buscarYaGuardada(productoId: string, id: string | undefined): Promise<ImagenGuardada | null> {
    const imagen = id ? await this.repositorio.buscar(id) : null;
    if (imagen && imagen.productoId !== productoId) throw new ConflictException('Ese id ya es de otra foto.');
    return imagen;
  }

  /** Busca la foto y verifica que sea de ese producto (evita tocar fotos ajenas cambiando la URL). */
  private async buscarDelProducto(productoId: string, imagenId: string): Promise<ImagenGuardada> {
    const imagen = await this.repositorio.buscar(imagenId);
    if (!imagen || imagen.productoId !== productoId) throw new NotFoundException('La foto no existe en este producto.');
    return imagen;
  }

  /** Borra del almacenamiento externo; si falla, solo lo registra (la base ya quedó correcta). */
  private async borrarDelAlmacen(publicId: string): Promise<void> {
    try {
      await this.almacen.eliminar(publicId);
    } catch (error) {
      this.logger.warn(`No se pudo borrar ${publicId} de Cloudinary: ${error instanceof Error ? error.message : error}`);
    }
  }
}
