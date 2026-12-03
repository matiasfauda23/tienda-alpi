import 'server-only';

const URL_POR_DEFECTO = 'http://localhost:3000';

/** Dirección pública del sitio, sin barra final (para links absolutos en metadatos y sitemap). */
export function obtenerUrlSitio(): string {
  const url = process.env.URL_SITIO || URL_POR_DEFECTO;
  return new URL(url).origin;
}
