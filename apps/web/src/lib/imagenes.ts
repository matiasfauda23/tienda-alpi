import type { ImagenProducto, Producto } from './api/tipos';

const PATRON_CLOUDINARY = /^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(.+)$/;
const ANCHO_MAXIMO = 2000;

export type OpcionesImagen = {
  ancho: number;
  alto?: number;
  recorte?: 'limit' | 'fill';
  // 'jpg' para las vistas previas de WhatsApp y redes, que no siempre entienden WebP o AVIF
  formato?: 'auto' | 'jpg';
};

/** Lleva una medida a un entero entre 1 y el máximo. */
function limitarMedida(medida: number): number {
  return Math.min(ANCHO_MAXIMO, Math.max(1, Math.round(medida)));
}

/** Arma la URL de Cloudinary con el tamaño pedido, el formato más liviano y calidad automática. */
export function armarUrlImagen(url: string, { ancho, alto, recorte = 'limit', formato = 'auto' }: OpcionesImagen): string {
  const partes = url.match(PATRON_CLOUDINARY);
  if (!partes) return url;
  const transformacion = [
    `w_${limitarMedida(ancho)}`,
    alto ? `h_${limitarMedida(alto)}` : null,
    `c_${recorte}`,
    `f_${formato}`,
    'q_auto',
  ]
    .filter(Boolean)
    .join(',');
  return `${partes[1]}${transformacion}/${partes[2]}`;
}

/** Devuelve las fotos del producto ordenadas como las cargó Marce. */
export function obtenerImagenesEnOrden(producto: Producto): ImagenProducto[] {
  return [...(producto.imagenes ?? [])].sort((a, b) => a.orden - b.orden);
}

/** Devuelve las fotos con la principal primero (para mostrar en la tienda). */
export function obtenerImagenesParaMostrar(producto: Producto): ImagenProducto[] {
  return obtenerImagenesEnOrden(producto).sort((a, b) => Number(b.esPrincipal) - Number(a.esPrincipal));
}
