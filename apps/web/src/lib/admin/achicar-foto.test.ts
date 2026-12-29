import { describe, expect, it } from 'vitest';
import { calcularMedidas, esHeic, hayQueConvertir, PESO_LIVIANO } from './achicar-foto';

describe('calcularMedidas', () => {
  it('lleva el lado más largo a 2000 px sin deformar', () => {
    expect(calcularMedidas({ ancho: 4000, alto: 3000 })).toEqual({ ancho: 2000, alto: 1500 });
    expect(calcularMedidas({ ancho: 3000, alto: 4000 })).toEqual({ ancho: 1500, alto: 2000 });
  });

  it('no agranda las fotos chicas', () => {
    expect(calcularMedidas({ ancho: 800, alto: 600 })).toEqual({ ancho: 800, alto: 600 });
  });
});

describe('hayQueConvertir', () => {
  const liviana = { ancho: 1200, alto: 900, nombre: 'logo.png', peso: 300_000 };

  it('deja como está una foto liviana, por ejemplo un PNG con transparencia', () => {
    expect(hayQueConvertir(liviana)).toBe(false);
    expect(hayQueConvertir({ ...liviana, ancho: 2000, peso: PESO_LIVIANO })).toBe(false);
  });

  it('convierte si pasa los 2000 px, si pesa mucho o si es HEIC', () => {
    expect(hayQueConvertir({ ...liviana, alto: 2001 })).toBe(true);
    expect(hayQueConvertir({ ...liviana, peso: PESO_LIVIANO + 1 })).toBe(true);
    expect(hayQueConvertir({ ...liviana, nombre: 'IMG_0001.HEIC' })).toBe(true);
  });
});

describe('esHeic', () => {
  it('reconoce las dos extensiones, sin importar mayúsculas', () => {
    expect(['a.heic', 'a.HEIF', 'a.jpg', 'heic.png'].map(esHeic)).toEqual([true, true, false, false]);
  });
});
