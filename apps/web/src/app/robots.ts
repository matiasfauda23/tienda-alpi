import type { MetadataRoute } from 'next';
import { obtenerUrlSitio } from '@/lib/sitio';

/** Le indica a los buscadores qué pueden indexar: la tienda sí; el panel, el pedido y la API interna no. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/admin', '/pedido', '/api/'] },
    sitemap: `${obtenerUrlSitio()}/sitemap.xml`,
  };
}
