import type { ImagenSubida } from './imagen.tipos';

/** Token para inyectar el almacenamiento de imágenes (Cloudinary en la app, uno simulado en los tests). */
export const ALMACEN_IMAGENES = Symbol('ALMACEN_IMAGENES');

/** Lo que el servicio necesita de cualquier almacenamiento de imágenes. */
export interface AlmacenImagenes {
  subir(contenido: Buffer, carpeta: string): Promise<ImagenSubida>;
  eliminar(publicId: string): Promise<void>;
}
