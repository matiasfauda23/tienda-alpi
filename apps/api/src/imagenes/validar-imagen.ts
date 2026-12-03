import { BadRequestException } from '@nestjs/common';
import type { ArchivoImagen, FormatoImagen } from './imagen.tipos';

export const TAMANIO_MAXIMO_IMAGEN = 10 * 1024 * 1024;
const FIRMA_PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const MARCAS_AVIF = ['avif', 'avis'];
const MARCAS_HEIC = ['heic', 'heix', 'heim', 'heis', 'hevc', 'hevx', 'mif1', 'msf1'];

/** Mira los primeros bytes del archivo y devuelve su formato real, o null si no es una imagen aceptada. */
export function detectarFormatoImagen(contenido: Buffer): FormatoImagen | null {
  if (contenido.length < 12) return null;
  if (contenido[0] === 0xff && contenido[1] === 0xd8 && contenido[2] === 0xff) return 'jpeg';
  if (contenido.subarray(0, 8).equals(FIRMA_PNG)) return 'png';
  if (contenido.toString('ascii', 0, 4) === 'RIFF' && contenido.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  if (contenido.toString('ascii', 4, 8) === 'ftyp') {
    const marca = contenido.toString('ascii', 8, 12);
    if (MARCAS_AVIF.includes(marca)) return 'avif';
    if (MARCAS_HEIC.includes(marca)) return 'heic';
  }
  return null;
}

/** Verifica que llegó un archivo, que no supera el tamaño y que es una imagen de verdad. */
export function validarArchivoImagen(archivo: ArchivoImagen | undefined): FormatoImagen {
  if (!archivo) throw new BadRequestException('Elegí una foto para subir (campo "archivo").');
  if (archivo.size === 0) throw new BadRequestException('El archivo está vacío.');
  if (archivo.size > TAMANIO_MAXIMO_IMAGEN) throw new BadRequestException('La foto supera los 10 MB.');
  const formato = detectarFormatoImagen(archivo.buffer);
  if (!formato) throw new BadRequestException('El archivo no es una foto válida (JPG, PNG, WebP, AVIF o HEIC).');
  return formato;
}
