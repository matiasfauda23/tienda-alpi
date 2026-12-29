import type { Page, Route } from '@playwright/test';
import { URL_WEB } from './configuracion';

const CABECERAS = { 'access-control-allow-origin': URL_WEB, 'access-control-allow-credentials': 'true' };
const MINIATURA = '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320"><rect width="320" height="320" fill="#a3b18a"/></svg>';
const RUTA_PRODUCTO = /\/api\/admin\/productos\/[^/]+$/;
const RUTA_IMAGENES = /\/api\/admin\/productos\/[^/]+\/imagenes$/;

export type SubidaRecibida = { id: string; nombre: string; tipo: string; contenido: Buffer };
type Opciones = {
  fotosPrevias?: number;
  falla?: (numeroDePedido: number) => boolean;
  /** Pedidos en los que la foto se guarda pero la respuesta no llega, como al cortarse la señal. */
  pierdeRespuesta?: (numeroDePedido: number) => boolean;
};

/** Lee del formulario enviado el id, el nombre, el tipo y los bytes de la foto. */
function leerSubida(pedido: Route): SubidaRecibida {
  const cuerpo = pedido.request().postDataBuffer() ?? Buffer.alloc(0);
  const separador = cuerpo.subarray(0, cuerpo.indexOf('\r\n'));
  // La foto es la única parte del formulario que tiene "filename"
  const parte = Math.max(0, cuerpo.indexOf('filename="'));
  const desde = cuerpo.indexOf('\r\n\r\n', parte) + 4;
  const encabezado = cuerpo.subarray(parte, desde).toString('latin1');
  return {
    id: cuerpo.subarray(0, parte).toString('latin1').match(/name="id"\r\n\r\n([^\r\n]+)/)?.[1] ?? '',
    nombre: encabezado.match(/filename="([^"]+)"/)?.[1] ?? '',
    tipo: encabezado.match(/Content-Type: ([^\r\n]+)/)?.[1] ?? '',
    contenido: cuerpo.subarray(desde, cuerpo.indexOf(Buffer.concat([Buffer.from('\r\n'), separador]), desde)),
  };
}

/**
 * Hace de API de fotos: en las pruebas no hay Cloudinary. Guarda en memoria las fotos del producto que está abierto
 * y devuelve la lista de lo que se subió, incluidos los intentos que fallaron.
 */
export async function simularFotos(page: Page, { fotosPrevias = 0, falla = () => false, pierdeRespuesta = () => false }: Opciones = {}) {
  const recibidas: SubidaRecibida[] = [];
  let producto: Record<string, unknown> = {};
  const ids = Array.from({ length: fotosPrevias }, (_, indice) => `foto-${indice}`);

  /** Arma el producto con las fotos que lleva subidas. */
  const conFotos = () => ({
    ...producto,
    imagenes: ids.map((id, orden) => ({
      id,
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
    const subida = leerSubida(pedido);
    recibidas.push(subida);
    if (falla(recibidas.length)) {
      return pedido.fulfill({ status: 503, headers: CABECERAS, json: { message: 'No se pudo guardar la foto.' } });
    }
    // Igual que la API: un id repetido es la misma foto
    const id = subida.id || `sin-id-${recibidas.length}`;
    if (!ids.includes(id)) ids.push(id);
    if (pierdeRespuesta(recibidas.length)) return pedido.abort();
    return pedido.fulfill({ status: 201, headers: CABECERAS, json: conFotos() });
  });
  return recibidas;
}

/** Arma un JPG chico de mentira, con los primeros bytes de uno verdadero. */
export function crearFotoLiviana(nombre: string) {
  return { name: nombre, mimeType: 'image/jpeg', buffer: Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]) };
}

type FotoDibujada = { nombre: string; tipo: 'image/jpeg' | 'image/png'; ancho: number; alto: number; ruido?: boolean };

/** Dibuja en el navegador una foto de verdad; con "ruido" pesa mucho, como las de una cámara buena. */
export async function dibujarFoto(page: Page, { nombre, tipo, ancho, alto, ruido = false }: FotoDibujada) {
  const base64 = await page.evaluate(
    async (datos) => {
      const lienzo = document.createElement('canvas');
      lienzo.width = datos.ancho;
      lienzo.height = datos.alto;
      const pincel = lienzo.getContext('2d')!;
      if (datos.ruido) {
        const pixeles = pincel.createImageData(datos.ancho, datos.alto);
        for (let i = 0; i < pixeles.data.length; i += 1) pixeles.data[i] = i % 4 === 3 ? 255 : Math.random() * 255;
        pincel.putImageData(pixeles, 0, 0);
      } else {
        pincel.fillRect(0, 0, datos.ancho / 2, datos.alto / 2);
      }
      return lienzo.toDataURL(datos.tipo, 1).split(',')[1];
    },
    { ancho, alto, tipo, ruido },
  );
  return { name: nombre, mimeType: tipo, buffer: Buffer.from(base64, 'base64') };
}

/** Lee el ancho y el alto de un JPG recorriendo sus bloques. */
export function leerMedidasJpg(contenido: Buffer): { ancho: number; alto: number } {
  let posicion = 2;
  while (posicion < contenido.length) {
    const marca = contenido[posicion + 1];
    const esMedidas = marca >= 0xc0 && marca <= 0xc3;
    if (esMedidas) return { alto: contenido.readUInt16BE(posicion + 5), ancho: contenido.readUInt16BE(posicion + 7) };
    posicion += 2 + contenido.readUInt16BE(posicion + 2);
  }
  throw new Error('No es un JPG con medidas.');
}
