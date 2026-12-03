import 'server-only';
import { cacheLife, cacheTag } from 'next/cache';
import { armarConsultaApi, type FiltrosCatalogo } from '../catalogo';
import { ErrorDeApi, pedirALaApi } from './cliente';
import type { PaginaDeResultados, Producto } from './tipos';

const FORMATO_SLUG = /^[a-z0-9-]{1,120}$/;

/** Trae una página del catálogo con los filtros dados (se invalida con la etiqueta 'productos'). */
export async function obtenerProductos(
  filtros: FiltrosCatalogo,
): Promise<PaginaDeResultados<Producto>> {
  'use cache';
  cacheLife('hours');
  cacheTag('productos');
  return pedirALaApi<PaginaDeResultados<Producto>>(armarConsultaApi(filtros));
}

/** Trae un producto por su slug, o null si no existe o el slug es inválido. */
export async function obtenerProducto(slug: string): Promise<Producto | null> {
  'use cache';
  cacheLife('hours');
  cacheTag('productos');
  if (!FORMATO_SLUG.test(slug)) return null;
  try {
    return await pedirALaApi<Producto>(`/productos/${slug}`);
  } catch (error) {
    if (error instanceof ErrorDeApi && error.estado === 404) return null;
    throw error;
  }
}

const PRODUCTOS_POR_PAGINA_SITEMAP = 48;
const PAGINAS_MAXIMAS_SITEMAP = 50;

/** Trae los slugs de todos los productos visibles, de a 48 por pedido (para el sitemap). */
export async function obtenerSlugsDeProductos(): Promise<string[]> {
  'use cache';
  cacheLife('hours');
  cacheTag('productos');
  const slugs: string[] = [];
  for (let pagina = 1; pagina <= PAGINAS_MAXIMAS_SITEMAP; pagina += 1) {
    const resultado = await pedirALaApi<PaginaDeResultados<Producto>>(
      `/productos?porPagina=${PRODUCTOS_POR_PAGINA_SITEMAP}&pagina=${pagina}`,
    );
    slugs.push(...resultado.items.map((producto) => producto.slug));
    if (pagina >= resultado.totalPaginas) break;
  }
  return slugs;
}
