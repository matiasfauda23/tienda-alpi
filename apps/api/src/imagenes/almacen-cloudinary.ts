import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { v2 as cloudinary, type UploadApiResponse } from 'cloudinary';
import type { AlmacenImagenes } from './almacen-imagenes';
import type { ImagenSubida } from './imagen.tipos';

const LADO_MAXIMO = 2000;

/** Guarda y borra imágenes en Cloudinary. */
@Injectable()
export class AlmacenCloudinary implements AlmacenImagenes {
  private readonly logger = new Logger(AlmacenCloudinary.name);
  private readonly configurado: boolean;

  constructor(configuracion: ConfigService) {
    const cloudName = configuracion.get<string>('CLOUDINARY_CLOUD_NAME');
    const apiKey = configuracion.get<string>('CLOUDINARY_API_KEY');
    const apiSecret = configuracion.get<string>('CLOUDINARY_API_SECRET');
    this.configurado = Boolean(cloudName && apiKey && apiSecret);
    if (this.configurado) {
      cloudinary.config({ cloud_name: cloudName, api_key: apiKey, api_secret: apiSecret, secure: true });
    } else {
      this.logger.warn('Subida de fotos desactivada: faltan las credenciales de Cloudinary.');
    }
  }

  /** Sube la imagen achicada a 2000 px como máximo y devuelve su URL y su identificador. */
  async subir(contenido: Buffer, carpeta: string): Promise<ImagenSubida> {
    this.exigirConfiguracion();
    try {
      const resultado = await new Promise<UploadApiResponse>((resolver, rechazar) => {
        const flujo = cloudinary.uploader.upload_stream(
          {
            folder: carpeta,
            resource_type: 'image',
            transformation: [{ width: LADO_MAXIMO, height: LADO_MAXIMO, crop: 'limit' }],
          },
          (error, respuesta) => (error || !respuesta ? rechazar(error ?? new Error('Sin respuesta')) : resolver(respuesta)),
        );
        flujo.end(contenido);
      });
      return { url: resultado.secure_url, publicId: resultado.public_id };
    } catch (error) {
      this.logger.error(`Cloudinary rechazó la subida: ${this.describir(error)}`);
      throw new ServiceUnavailableException('No se pudo guardar la foto. Probá de nuevo en un momento.');
    }
  }

  /** Borra la imagen de Cloudinary (y de su caché). */
  async eliminar(publicId: string): Promise<void> {
    this.exigirConfiguracion();
    await cloudinary.uploader.destroy(publicId, { invalidate: true, resource_type: 'image' });
  }

  /** Corta con un mensaje claro si Cloudinary no está configurado. */
  private exigirConfiguracion(): void {
    if (!this.configurado) throw new ServiceUnavailableException('La subida de fotos no está configurada.');
  }

  /** Saca un texto legible de los errores de Cloudinary, que no siempre son instancias de Error. */
  private describir(error: unknown): string {
    if (error instanceof Error) return error.message;
    if (typeof error === 'object' && error !== null && 'message' in error) return String(error.message);
    return String(error);
  }
}
