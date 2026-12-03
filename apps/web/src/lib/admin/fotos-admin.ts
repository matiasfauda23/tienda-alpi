export const TAMANIO_MAXIMO_FOTO = 10 * 1024 * 1024;
export const MAXIMO_FOTOS = 10;
const EXTENSIONES_ACEPTADAS = ['.jpg', '.jpeg', '.png', '.webp', '.avif', '.heic', '.heif'];

/** Revisa la foto antes de subirla (la API la vuelve a revisar, incluido su contenido real). */
export function validarFoto(archivo: { name: string; size: number }): string | null {
  const nombre = archivo.name.toLowerCase();
  if (!EXTENSIONES_ACEPTADAS.some((extension) => nombre.endsWith(extension))) {
    return `"${archivo.name}" no es una foto (JPG, PNG, WebP, AVIF o HEIC).`;
  }
  if (archivo.size === 0) return `"${archivo.name}" está vacío.`;
  if (archivo.size > TAMANIO_MAXIMO_FOTO) return `"${archivo.name}" supera los 10 MB.`;
  return null;
}

/** Calcula cuántas fotos más se pueden subir a un producto. */
export function calcularLugaresLibres(fotosActuales: number): number {
  return Math.max(0, MAXIMO_FOTOS - fotosActuales);
}
