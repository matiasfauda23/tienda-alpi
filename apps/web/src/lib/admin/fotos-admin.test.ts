import { describe, expect, it } from 'vitest';
import { calcularLugaresLibres, validarFoto } from './fotos-admin';

describe('validarFoto', () => {
  it('acepta fotos de celular y de compu, sin importar mayúsculas', () => {
    expect(validarFoto({ name: '20230223_151733.jpg', size: 8_600_000 })).toBeNull();
    expect(validarFoto({ name: 'IMG_0001.HEIC', size: 2_000_000 })).toBeNull();
  });

  it('rechaza otros formatos, vacíos y archivos grandes', () => {
    expect(validarFoto({ name: 'logo.svg', size: 1000 })).toContain('no es una foto');
    expect(validarFoto({ name: 'precios.pdf', size: 1000 })).toContain('no es una foto');
    expect(validarFoto({ name: 'foto.jpg', size: 0 })).toContain('vacío');
    expect(validarFoto({ name: 'foto.jpg', size: 11 * 1024 * 1024 })).toContain('10 MB');
  });
});

describe('calcularLugaresLibres', () => {
  it('nunca da negativo', () => {
    expect(calcularLugaresLibres(3)).toBe(7);
    expect(calcularLugaresLibres(10)).toBe(0);
    expect(calcularLugaresLibres(12)).toBe(0);
  });
});
