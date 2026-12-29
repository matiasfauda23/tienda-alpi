/** Formatos de imagen que se aceptan (detectados por su contenido, no por el nombre). */
export type FormatoImagen = 'jpeg' | 'png' | 'webp' | 'avif' | 'heic';

/** Archivo recibido en la petición (los campos que usamos de lo que entrega Multer). */
export type ArchivoImagen = {
  buffer: Buffer;
  originalname: string;
  mimetype: string;
  size: number;
};

/** Resultado de guardar una imagen en el almacenamiento externo. */
export type ImagenSubida = { url: string; publicId: string };

/** Datos para guardar una imagen nueva en la base. */
export type DatosNuevaImagen = ImagenSubida & {
  id?: string;
  productoId: string;
  textoAlternativo: string;
  orden: number;
  esPrincipal: boolean;
};

/** Datos de una imagen que el servicio necesita para validar y borrar. */
export type ImagenGuardada = { id: string; productoId: string; publicId: string; esPrincipal: boolean };
