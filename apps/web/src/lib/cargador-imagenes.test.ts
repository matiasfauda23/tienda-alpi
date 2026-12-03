import { describe, expect, it } from 'vitest';
import cargadorImagenes from './cargador-imagenes';

describe('cargadorImagenes', () => {
  it('pide a Cloudinary el ancho que necesita la pantalla', () => {
    const url = 'https://res.cloudinary.com/demo/image/upload/v1/tienda-alpi/foto.jpg';
    expect(cargadorImagenes({ src: url, width: 640 })).toBe(
      'https://res.cloudinary.com/demo/image/upload/w_640,c_limit,f_auto,q_auto/v1/tienda-alpi/foto.jpg',
    );
  });
});
