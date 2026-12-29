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

/** Foto que no se subió y por qué; "reintentable" si la misma foto puede andar en otro intento. */
export type FotoFallida<A> = { archivo: A; motivo: string; reintentable: boolean };

export type SeleccionDeFotos<A> = { aSubir: A[]; rechazadas: FotoFallida<A>[]; sobrantes: number };

/** Separa las fotos elegidas en las que se suben, las que no sirven y cuántas no entran por el máximo. */
export function repartirFotos<A extends { name: string; size: number }>(
  elegidas: readonly A[],
  lugaresLibres: number,
): SeleccionDeFotos<A> {
  const revisadas = elegidas.map((archivo) => ({ archivo, motivo: validarFoto(archivo) }));
  const validas = revisadas.filter(({ motivo }) => motivo === null).map(({ archivo }) => archivo);
  const rechazadas = revisadas.flatMap(({ archivo, motivo }) =>
    motivo === null ? [] : [{ archivo, motivo, reintentable: false }],
  );
  const aSubir = validas.slice(0, lugaresLibres);
  return { aSubir, rechazadas, sobrantes: validas.length - aSubir.length };
}

/** Cuenta cómo terminó la subida, por ejemplo "Subimos 4 de 5 fotos." */
export function describirSubida(subidas: number, total: number): string {
  if (subidas === 0) return total === 1 ? 'No pudimos subir la foto.' : 'No pudimos subir ninguna foto.';
  if (subidas < total) return `Subimos ${subidas} de ${total} fotos.`;
  return total === 1 ? 'Foto subida.' : `Subimos las ${total} fotos.`;
}

/** Explica cuántas fotos quedaron afuera por el máximo; null si entraron todas. */
export function describirSobrantes(sobrantes: number): string | null {
  if (sobrantes === 0) return null;
  const cuantas = sobrantes === 1 ? 'Quedó 1 foto afuera' : `Quedaron ${sobrantes} fotos afuera`;
  return `${cuantas}: un producto puede tener hasta ${MAXIMO_FOTOS}.`;
}
