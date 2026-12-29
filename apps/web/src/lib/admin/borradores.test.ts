import { beforeEach, describe, expect, it } from 'vitest';
import {
  armarClaveBorrador,
  borrarBorrador,
  borrarBorradoresDe,
  borrarBorradoresVencidos,
  decidirRecuperacion,
  DURACION_BORRADOR_MS,
  guardarBorrador,
  hayBorradoresDe,
  hayBorradorPendiente,
  leerBorrador,
  serializar,
  type Almacen,
} from './borradores';

const AHORA = Date.UTC(2026, 11, 27);
const ORIGINAL = { nombre: 'Mate', activo: true };
const ESCRITO = { nombre: 'Mate Imperial', activo: true };
const CLAVE = armarClaveBorrador('admin-1', 'producto', 'p1');

/** Crea un almacén en memoria con el mismo comportamiento que localStorage. */
function crearAlmacen(): Almacen {
  const datos = new Map<string, string>();
  return {
    get length() {
      return datos.size;
    },
    key: (indice) => [...datos.keys()][indice] ?? null,
    getItem: (clave) => datos.get(clave) ?? null,
    setItem: (clave, valor) => void datos.set(clave, valor),
    removeItem: (clave) => void datos.delete(clave),
  };
}

/** Almacén de un navegador que lo tiene bloqueado: cualquier uso falla. */
const ALMACEN_BLOQUEADO = new Proxy({} as Almacen, {
  get: () => {
    throw new DOMException('Bloqueado', 'SecurityError');
  },
});

let almacen: Almacen;
beforeEach(() => {
  almacen = crearAlmacen();
});

describe('guardar y leer', () => {
  it('devuelve lo guardado hasta que se borra', () => {
    guardarBorrador(almacen, CLAVE, serializar(ORIGINAL), ESCRITO, AHORA);
    expect(leerBorrador(almacen, CLAVE, ORIGINAL, AHORA)?.valor).toEqual(ESCRITO);

    borrarBorrador(almacen, CLAVE);
    expect(leerBorrador(almacen, CLAVE, ORIGINAL, AHORA)).toBeNull();
  });

  it('vence a los 7 días', () => {
    guardarBorrador(almacen, CLAVE, 'base', ESCRITO, AHORA);
    expect(leerBorrador(almacen, CLAVE, ORIGINAL, AHORA + DURACION_BORRADOR_MS)).not.toBeNull();
    expect(leerBorrador(almacen, CLAVE, ORIGINAL, AHORA + DURACION_BORRADOR_MS + 1)).toBeNull();
  });

  it.each([
    ['texto roto', '{'],
    ['otra cosa', '"hola"'],
    ['nada adentro', 'null'],
    ['un campo que falta', JSON.stringify({ base: '', guardadoEn: AHORA, valor: { nombre: 'Mate' } })],
    ['un campo de otro tipo', JSON.stringify({ base: '', guardadoEn: AHORA, valor: { nombre: 1, activo: true } })],
  ])('ignora un borrador con %s', (_caso, texto) => {
    almacen.setItem(CLAVE, texto);
    expect(leerBorrador(almacen, CLAVE, ORIGINAL, AHORA)).toBeNull();
  });

  it('revisa cada elemento de una lista', () => {
    const modelo = [{ pregunta: '', respuesta: '' }];
    guardarBorrador(almacen, CLAVE, '', [{ pregunta: 'a', respuesta: 'b' }, { pregunta: 'c' }], AHORA);
    expect(leerBorrador(almacen, CLAVE, modelo, AHORA)).toBeNull();

    guardarBorrador(almacen, CLAVE, '', [], AHORA);
    expect(leerBorrador(almacen, CLAVE, modelo, AHORA)?.valor).toEqual([]);
  });

  it.each([
    ['bloqueado', ALMACEN_BLOQUEADO],
    ['inexistente', null],
  ])('con el almacenamiento %s no falla', (_caso, sinAlmacen) => {
    guardarBorrador(sinAlmacen, CLAVE, '', ESCRITO);
    borrarBorrador(sinAlmacen, CLAVE);
    borrarBorradoresDe(sinAlmacen, 'admin-1');
    borrarBorradoresVencidos(sinAlmacen);
    expect(leerBorrador(sinAlmacen, CLAVE, ORIGINAL)).toBeNull();
    expect(hayBorradoresDe(sinAlmacen, 'admin-1')).toBe(false);
  });
});

describe('limpieza', () => {
  it('sabe si un administrador tiene borradores, sin mezclar los de otro', () => {
    guardarBorrador(almacen, CLAVE, '', ESCRITO, AHORA);
    expect(hayBorradoresDe(almacen, 'admin-1')).toBe(true);
    expect(hayBorradoresDe(almacen, 'admin-2')).toBe(false);
  });

  it('al salir borra solo los borradores de ese administrador', () => {
    const deOtro = armarClaveBorrador('admin-2', 'producto', 'p1');
    guardarBorrador(almacen, CLAVE, '', ESCRITO, AHORA);
    guardarBorrador(almacen, armarClaveBorrador('admin-1', 'contacto'), '', ESCRITO, AHORA);
    guardarBorrador(almacen, deOtro, '', ESCRITO, AHORA);
    almacen.setItem('alpi-pedido', '[]');

    borrarBorradoresDe(almacen, 'admin-1');
    expect([almacen.key(0), almacen.key(1), almacen.length]).toEqual([deOtro, 'alpi-pedido', 2]);
  });

  it('borra los vencidos y los rotos, y conserva los vigentes y lo que no es un borrador', () => {
    guardarBorrador(almacen, CLAVE, '', ESCRITO, AHORA);
    guardarBorrador(almacen, armarClaveBorrador('admin-1', 'viejo'), '', ESCRITO, AHORA - DURACION_BORRADOR_MS - 1);
    almacen.setItem(armarClaveBorrador('admin-1', 'roto'), '{');
    almacen.setItem('alpi-pedido', '[]');

    borrarBorradoresVencidos(almacen, AHORA);
    expect([almacen.key(0), almacen.key(1), almacen.length]).toEqual([CLAVE, 'alpi-pedido', 2]);
  });
});

describe('decidirRecuperacion', () => {
  const borrador = { base: serializar(ORIGINAL), valor: ESCRITO, guardadoEn: AHORA };

  it('sin borrador no hace nada', () => {
    expect(decidirRecuperacion(null, ORIGINAL)).toEqual({ tipo: 'ninguna' });
  });

  it('si el dato no cambió, recupera sin importar el orden de los campos', () => {
    expect(decidirRecuperacion(borrador, { activo: true, nombre: 'Mate' })).toEqual({ tipo: 'recuperar', valor: ESCRITO });
  });

  it('si el dato cambió, pregunta y ofrece el borrador entero', () => {
    expect(decidirRecuperacion(borrador, { nombre: 'Mate', activo: false })).toEqual({ tipo: 'preguntar', valor: ESCRITO });
  });

  it('si lo escrito ya está guardado, no hay nada que recuperar', () => {
    expect(decidirRecuperacion(borrador, ESCRITO)).toEqual({ tipo: 'ninguna' });
  });
});

describe('hayBorradorPendiente', () => {
  it('avisa solo si hay algo escrito que difiere de lo guardado', () => {
    expect(hayBorradorPendiente(almacen, CLAVE, ORIGINAL, ORIGINAL)).toBe(false);
    guardarBorrador(almacen, CLAVE, serializar(ORIGINAL), ESCRITO);
    expect(hayBorradorPendiente(almacen, CLAVE, ORIGINAL, ORIGINAL)).toBe(true);
    expect(hayBorradorPendiente(almacen, CLAVE, ESCRITO, ORIGINAL)).toBe(false);
  });
});
