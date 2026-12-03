import { Inject, Injectable, Logger } from '@nestjs/common';
import { ALMACEN_IMAGENES, type AlmacenImagenes } from '../imagenes/almacen-imagenes';
import type { ArchivoImagen } from '../imagenes/imagen.tipos';
import { validarArchivoImagen } from '../imagenes/validar-imagen';
import { ContenidoService } from './contenido.service';
import type { ContenidoSitio } from './contenido.tipos';

const CARPETA_BANNER = 'tienda-alpi/banner';

/** Sube, reemplaza y quita la foto del banner del inicio. */
@Injectable()
export class ImagenBannerService {
  private readonly logger = new Logger(ImagenBannerService.name);

  constructor(
    private readonly contenido: ContenidoService,
    @Inject(ALMACEN_IMAGENES) private readonly almacen: AlmacenImagenes,
  ) {}

  /** Valida y sube la foto nueva; recién cuando quedó guardada, borra la anterior. */
  async subir(archivo: ArchivoImagen | undefined): Promise<ContenidoSitio> {
    validarArchivoImagen(archivo);
    const subida = await this.almacen.subir((archivo as ArchivoImagen).buffer, CARPETA_BANNER);
    let resultado: Awaited<ReturnType<ContenidoService['reemplazarImagenBanner']>>;
    try {
      resultado = await this.contenido.reemplazarImagenBanner(subida);
    } catch (error) {
      await this.borrarDelAlmacen(subida.publicId);
      throw error;
    }
    if (resultado.anterior) await this.borrarDelAlmacen(resultado.anterior.publicId);
    return resultado.contenido;
  }

  /** Quita la foto del banner y la borra de Cloudinary. */
  async quitar(): Promise<ContenidoSitio> {
    const { contenido, anterior } = await this.contenido.reemplazarImagenBanner(null);
    if (anterior) await this.borrarDelAlmacen(anterior.publicId);
    return contenido;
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
