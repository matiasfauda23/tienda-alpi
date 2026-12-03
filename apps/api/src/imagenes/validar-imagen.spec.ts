import { BadRequestException } from '@nestjs/common';
import { detectarFormatoImagen, validarArchivoImagen } from './validar-imagen';

/** Arma un buffer con los bytes iniciales dados, completado hasta 16 bytes. */
function conInicio(...partes: (number[] | string)[]): Buffer {
  const bytes = Buffer.concat(partes.map((p) => (typeof p === 'string' ? Buffer.from(p, 'ascii') : Buffer.from(p))));
  return Buffer.concat([bytes, Buffer.alloc(Math.max(0, 16 - bytes.length))]);
}

/** Arma un archivo de prueba con el contenido dado. */
function archivo(buffer: Buffer, size = buffer.length) {
  return { buffer, size, originalname: 'foto.jpg', mimetype: 'image/jpeg' };
}

describe('detectarFormatoImagen', () => {
  it('reconoce cada formato por su firma', () => {
    expect(detectarFormatoImagen(conInicio([0xff, 0xd8, 0xff, 0xe0]))).toBe('jpeg');
    expect(detectarFormatoImagen(conInicio([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe('png');
    expect(detectarFormatoImagen(conInicio('RIFF', [0, 0, 0, 0], 'WEBP'))).toBe('webp');
    expect(detectarFormatoImagen(conInicio([0, 0, 0, 0x18], 'ftyp', 'avif'))).toBe('avif');
    expect(detectarFormatoImagen(conInicio([0, 0, 0, 0x18], 'ftyp', 'heic'))).toBe('heic');
  });

  it('rechaza archivos que no son imágenes, aunque se llamen .jpg', () => {
    expect(detectarFormatoImagen(conInicio('MZ'))).toBeNull(); // un .exe de Windows
    expect(detectarFormatoImagen(conInicio('%PDF-1.7'))).toBeNull();
    expect(detectarFormatoImagen(conInicio('<svg xmlns='))).toBeNull(); // SVG puede traer scripts
    expect(detectarFormatoImagen(Buffer.from([0xff, 0xd8]))).toBeNull(); // demasiado corto
  });
});

describe('validarArchivoImagen', () => {
  it('devuelve el formato de una imagen válida', () => {
    expect(validarArchivoImagen(archivo(conInicio([0xff, 0xd8, 0xff, 0xe0])))).toBe('jpeg');
  });

  it('rechaza la falta de archivo, los vacíos, los grandes y los falsos', () => {
    expect(() => validarArchivoImagen(undefined)).toThrow(BadRequestException);
    expect(() => validarArchivoImagen(archivo(Buffer.alloc(0)))).toThrow('vacío');
    expect(() => validarArchivoImagen(archivo(conInicio([0xff, 0xd8, 0xff]), 11 * 1024 * 1024))).toThrow('10 MB');
    expect(() => validarArchivoImagen(archivo(conInicio('hola, no soy una foto')))).toThrow('no es una foto');
  });
});
