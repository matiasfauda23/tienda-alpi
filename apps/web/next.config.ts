import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Las pruebas E2E usan otra carpeta para no mezclar su caché con la del servidor de desarrollo
  distDir: process.env.DIRECTORIO_NEXT ?? '.next',
  // Cloudinary ya optimiza las fotos: Next solo le pide el ancho justo para cada pantalla
  images: { loader: 'custom', loaderFile: './src/lib/cargador-imagenes.ts' },
};

export default nextConfig;
