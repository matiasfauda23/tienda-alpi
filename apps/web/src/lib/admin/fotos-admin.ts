import { achicarFoto, esHeic } from './achicar-foto';

export const TAMANIO_MAXIMO_FOTO = 10 * 1024 * 1024;
export const MAXIMO_FOTOS = 10;
const EXTENSIONES_ACEPTADAS = ['.jpg', '.jpeg', '.png', '.webp', '.avif', '.heic', '.heif'];

/** Revisa que el archivo elegido sea una foto (la API lo vuelve a revisar, incluido su contenido real). */
export function validarFoto(archivo: { name: string; size: number }): string | null {
  const nombre = archivo.name.toLowerCase();
  if (!EXTENSIONES_ACEPTADAS.some((extension) => nombre.endsWith(extension))) {
    return `"${archivo.name}" no se puede subir: tiene que ser una foto JPG, PNG, WebP, AVIF o HEIC.`;
  }
  if (archivo.size === 0) return `"${archivo.name}" está vacío.`;
  return null;
}

/** Explica qué hacer con una foto que ni achicada entra en el límite. */
export function describirFotoPesada({ name, size }: { name: string; size: number }): string {
  const problema = `"${name}" es muy pesada (${Math.ceil(size / 1024 / 1024)} MB) y no pudimos achicarla.`;
  return esHeic(name)
    ? `${problema} Si usás iPhone, en Ajustes → Cámara → Formatos elegí "Más compatible" y volvé a sacar la foto.`
    : `${problema} Probá con otra foto.`;
}

export type FotoPreparada = { lista: true; archivo: File } | { lista: false; motivo: string };

/** Deja la foto lista para subir: la achica si hace falta y recién después controla el peso. */
export async function prepararFoto(original: File): Promise<FotoPreparada> {
  const archivo = await achicarFoto(original);
  return archivo.size > TAMANIO_MAXIMO_FOTO
    ? { lista: false, motivo: describirFotoPesada(archivo) }
    : { lista: true, archivo };
}

/** Calcula cuántas fotos más se pueden subir a un producto. */
export function calcularLugaresLibres(fotosActuales: number): number {
  return Math.max(0, MAXIMO_FOTOS - fotosActuales);
}

/** Foto elegida, con el id que tendrá en la tienda: al reintentar usa el mismo, y así la API no la repite. */
export type FotoElegida<A> = { id: string; archivo: A };

/** Foto que no se subió y por qué; "reintentable" si la misma foto puede andar en otro intento. */
export type FotoFallida<A> = FotoElegida<A> & { motivo: string; reintentable: boolean };

export type SeleccionDeFotos<A> = { aSubir: FotoElegida<A>[]; rechazadas: FotoFallida<A>[]; sobrantes: number };

/** Separa las fotos elegidas en las que se suben, las que no sirven y cuántas no entran por el máximo. */
export function repartirFotos<A extends { name: string; size: number }>(
  elegidas: readonly FotoElegida<A>[],
  lugaresLibres: number,
): SeleccionDeFotos<A> {
  const validas = elegidas.filter(({ archivo }) => validarFoto(archivo) === null);
  const rechazadas = elegidas.flatMap((foto) => {
    const motivo = validarFoto(foto.archivo);
    return motivo === null ? [] : [{ ...foto, motivo, reintentable: false }];
  });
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
