import type { MetadataRoute } from 'next';
import { obtenerSlugsDeProductos } from '@/lib/api/consultas-productos';
import { obtenerUrlSitio } from '@/lib/sitio';

const PAGINAS_FIJAS = ['', '/productos', '/condiciones', '/preguntas-frecuentes'];

/** Trae los productos; si la API no responde, el sitemap sale igual con las páginas fijas. */
async function obtenerSlugsSinFallar(): Promise<string[]> {
  try {
    return await obtenerSlugsDeProductos();
  } catch (error) {
    console.error('Sitemap sin productos: no se pudo consultar la API', error);
    return [];
  }
}

/** Lista de páginas de la tienda para los buscadores: las fijas y una por producto. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const sitio = obtenerUrlSitio();
  const slugs = await obtenerSlugsSinFallar();
  return [
    ...PAGINAS_FIJAS.map((ruta) => ({
      url: `${sitio}${ruta}`,
      changeFrequency: 'weekly' as const,
      priority: ruta === '' ? 1 : 0.7,
    })),
    ...slugs.map((slug) => ({
      url: `${sitio}/productos/${slug}`,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    })),
  ];
}
