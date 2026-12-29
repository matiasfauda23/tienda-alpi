import { describe, expect, it } from 'vitest';
import {
  calcularLugaresLibres,
  describirFotoPesada,
  describirSobrantes,
  describirSubida,
  repartirFotos,
  validarFoto,
} from './fotos-admin';

describe('validarFoto', () => {
  it('acepta fotos de celular y de compu, sin importar mayúsculas', () => {
    expect(validarFoto({ name: '20230223_151733.jpg', size: 8_600_000 })).toBeNull();
    expect(validarFoto({ name: 'IMG_0001.HEIC', size: 2_000_000 })).toBeNull();
  });

  it('rechaza otros formatos, también de imagen, y dice cuáles sirven', () => {
    ['baile.gif', 'logo.svg', 'precios.pdf'].forEach((name) =>
      expect(validarFoto({ name, size: 1000 })).toBe(
        `"${name}" no se puede subir: tiene que ser una foto JPG, PNG, WebP, AVIF o HEIC.`,
      ),
    );
  });

  it('rechaza archivos vacíos', () => {
    expect(validarFoto({ name: 'foto.jpg', size: 0 })).toContain('vacío');
  });

  it('no rechaza por el peso: primero se intenta achicar', () => {
    expect(validarFoto({ name: 'foto.jpg', size: 14 * 1024 * 1024 })).toBeNull();
  });
});

describe('describirFotoPesada', () => {
  it('en una foto de iPhone dice qué cambiar en los ajustes', () => {
    expect(describirFotoPesada({ name: 'IMG_1234.heic', size: 14 * 1024 * 1024 })).toBe(
      '"IMG_1234.heic" es muy pesada (14 MB) y no pudimos achicarla. Si usás iPhone, en Ajustes → Cámara → Formatos elegí "Más compatible" y volvé a sacar la foto.',
    );
  });

  it('en las demás sugiere otra foto, y nunca muestra el mismo número que el límite', () => {
    expect(describirFotoPesada({ name: 'foto.jpg', size: 10.2 * 1024 * 1024 })).toBe(
      '"foto.jpg" es muy pesada (11 MB) y no pudimos achicarla. Probá con otra foto.',
    );
  });
});

describe('calcularLugaresLibres', () => {
  it('nunca da negativo', () => {
    expect(calcularLugaresLibres(3)).toBe(7);
    expect(calcularLugaresLibres(10)).toBe(0);
    expect(calcularLugaresLibres(12)).toBe(0);
  });
});

describe('repartirFotos', () => {
  const foto = (name: string) => ({ id: `id-${name}`, archivo: { name, size: 1000 } });

  it('una foto que no sirve no frena a las demás ni ocupa un lugar', () => {
    const reparto = repartirFotos([foto('a.jpg'), foto('precios.pdf'), foto('b.jpg')], 2);
    expect(reparto.aSubir).toEqual([foto('a.jpg'), foto('b.jpg')]);
    expect(reparto.rechazadas).toEqual([
      { ...foto('precios.pdf'), motivo: expect.stringContaining('precios.pdf'), reintentable: false },
    ]);
    expect(reparto.sobrantes).toBe(0);
  });

  it('cuenta las que no entran por el máximo', () => {
    expect(repartirFotos([foto('a.jpg'), foto('b.jpg'), foto('c.jpg')], 1).sobrantes).toBe(2);
  });
});

describe('mensajes de la subida', () => {
  it('dice cuántas subieron', () => {
    expect(describirSubida(1, 1)).toBe('Foto subida.');
    expect(describirSubida(3, 3)).toBe('Subimos las 3 fotos.');
    expect(describirSubida(4, 5)).toBe('Subimos 4 de 5 fotos.');
    expect(describirSubida(0, 1)).toBe('No pudimos subir la foto.');
    expect(describirSubida(0, 2)).toBe('No pudimos subir ninguna foto.');
  });

  it('avisa cuántas quedaron afuera por el máximo', () => {
    expect(describirSobrantes(0)).toBeNull();
    expect(describirSobrantes(1)).toBe('Quedó 1 foto afuera: un producto puede tener hasta 10.');
    expect(describirSobrantes(2)).toBe('Quedaron 2 fotos afuera: un producto puede tener hasta 10.');
  });
});
