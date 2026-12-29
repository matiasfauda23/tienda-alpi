import type { Page, Route } from '@playwright/test';
import { URL_WEB } from './configuracion';

const CABECERAS = { 'access-control-allow-origin': URL_WEB, 'access-control-allow-credentials': 'true' };
const MINIATURA = '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320"><rect width="320" height="320" fill="#a3b18a"/></svg>';
const RUTA_PRODUCTO = /\/api\/admin\/productos\/[^/]+$/;
const RUTA_IMAGENES = /\/api\/admin\/productos\/[^/]+\/imagenes$/;

export type SubidaRecibida = { nombre: string; tipo: string; peso: number };
type Opciones = { fotosPrevias?: number; falla?: (numeroDePedido: number) => boolean };

/** Lee del formulario enviado el nombre, el tipo y el peso aproximado de la foto. */
function leerSubida(pedido: Route): SubidaRecibida {
  const cuerpo = pedido.request().postDataBuffer() ?? Buffer.alloc(0);
  const inicio = cuerpo.subarray(0, 1000).toString('latin1');
  return {
    nombre: inicio.match(/filename="([^"]+)"/)?.[1] ?? '',
    tipo: inicio.match(/Content-Type: ([^\r\n]+)/)?.[1] ?? '',
    peso: cuerpo.length,
  };
}

/**
 * Hace de API de fotos: en las pruebas no hay Cloudinary. Guarda en memoria las fotos del producto que está abierto
 * y devuelve la lista de lo que se subió, incluidos los intentos que fallaron.
 */
export async function simularFotos(page: Page, { fotosPrevias = 0, falla = () => false }: Opciones = {}) {
  const recibidas: SubidaRecibida[] = [];
  let producto: Record<string, unknown> = {};
  let cantidad = fotosPrevias;

  /** Arma el producto con las fotos que lleva subidas. */
  const conFotos = () => ({
    ...producto,
    imagenes: Array.from({ length: cantidad }, (_, orden) => ({
      id: `foto-${orden}`,
      url: `https://res.cloudinary.com/pruebas/image/upload/v1/foto-${orden}.jpg`,
      textoAlternativo: '',
      esPrincipal: orden === 0,
      orden,
    })),
  });

  await page.route('**/res.cloudinary.com/**', (pedido) =>
    pedido.fulfill({ contentType: 'image/svg+xml', body: MINIATURA }),
  );
  await page.route(RUTA_PRODUCTO, async (pedido) => {
    if (pedido.request().method() !== 'GET') return pedido.continue();
    const respuesta = await pedido.fetch();
    producto = await respuesta.json();
    return pedido.fulfill({ response: respuesta, json: conFotos() });
  });
  await page.route(RUTA_IMAGENES, async (pedido) => {
    recibidas.push(leerSubida(pedido));
    if (falla(recibidas.length)) {
      return pedido.fulfill({ status: 503, headers: CABECERAS, json: { message: 'No se pudo guardar la foto.' } });
    }
    cantidad += 1;
    return pedido.fulfill({ status: 201, headers: CABECERAS, json: conFotos() });
  });
  return recibidas;
}

/** Arma un JPG chico de mentira, con los primeros bytes de uno verdadero. */
export function crearFotoLiviana(nombre: string) {
  return { name: nombre, mimeType: 'image/jpeg', buffer: Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]) };
}
