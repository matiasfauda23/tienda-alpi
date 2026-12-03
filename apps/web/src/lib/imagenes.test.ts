import { describe, expect, it } from 'vitest';
import type { Producto } from './api/tipos';
import { armarUrlImagen, obtenerImagenesEnOrden, obtenerImagenesParaMostrar } from './imagenes';

const URL_FOTO = 'https://res.cloudinary.com/demo/image/upload/v1/tienda-alpi/productos/p1/foto.jpg';

describe('armarUrlImagen', () => {
  it('inserta la transformación después de /upload/', () => {
    expect(armarUrlImagen(URL_FOTO, { ancho: 600 })).toBe(
      'https://res.cloudinary.com/demo/image/upload/w_600,c_limit,f_auto,q_auto/v1/tienda-alpi/productos/p1/foto.jpg',
    );
  });

  it('agrega alto y recorte, y limita medidas fuera de rango', () => {
    expect(armarUrlImagen(URL_FOTO, { ancho: 300, alto: 300, recorte: 'fill' })).toContain('w_300,h_300,c_fill,');
    expect(armarUrlImagen(URL_FOTO, { ancho: 99999 })).toContain('w_2000,');
    expect(armarUrlImagen(URL_FOTO, { ancho: -5 })).toContain('w_1,');
  });

  it('puede pedir JPG para las vistas previas', () => {
    expect(armarUrlImagen(URL_FOTO, { ancho: 1200, alto: 630, recorte: 'fill', formato: 'jpg' })).toContain(
      'w_1200,h_630,c_fill,f_jpg,q_auto/',
    );
  });

  it('no toca URLs que no son de Cloudinary', () => {
    expect(armarUrlImagen('https://otro.sitio/foto.jpg', { ancho: 600 })).toBe('https://otro.sitio/foto.jpg');
  });
});

describe('orden de las fotos', () => {
  const producto = {
    imagenes: [
      { id: 'b', url: '', textoAlternativo: '', orden: 1, esPrincipal: true },
      { id: 'a', url: '', textoAlternativo: '', orden: 0, esPrincipal: false },
      { id: 'c', url: '', textoAlternativo: '', orden: 2, esPrincipal: false },
    ],
  } as Producto;

  it('ordena por el orden cargado', () => {
    expect(obtenerImagenesEnOrden(producto).map((i) => i.id)).toEqual(['a', 'b', 'c']);
  });

  it('para mostrar, pone la principal primero', () => {
    expect(obtenerImagenesParaMostrar(producto).map((i) => i.id)).toEqual(['b', 'a', 'c']);
  });

  it('un producto sin fotos devuelve una lista vacía', () => {
    expect(obtenerImagenesParaMostrar({} as Producto)).toEqual([]);
  });
});
