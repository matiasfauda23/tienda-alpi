import type { Metadata } from 'next';
import { BarraAviso } from '@/componentes/layout/barra-aviso';
import { BotonWhatsApp } from '@/componentes/layout/boton-whatsapp';
import { Encabezado } from '@/componentes/layout/encabezado';
import { PiePagina } from '@/componentes/layout/pie-pagina';
import { obtenerContenido } from '@/lib/api/consultas';
import { armarUrlImagen } from '@/lib/imagenes';

/** Vista previa al compartir cualquier página de la tienda: nombre, idioma y la foto del banner. */
export async function generateMetadata(): Promise<Metadata> {
  const { banner } = await obtenerContenido();
  const imagenes = banner.imagen
    ? [
        {
          url: armarUrlImagen(banner.imagen.url, { ancho: 1200, alto: 630, recorte: 'fill', formato: 'jpg' }),
          width: 1200,
          height: 630,
          alt: 'Tienda Alpi',
        },
      ]
    : undefined;
  return { openGraph: { type: 'website', locale: 'es_AR', siteName: 'Tienda Alpi', images: imagenes } };
}

/** Estructura de las páginas públicas: aviso, encabezado, contenido, pie y botón de WhatsApp. */
export default async function LayoutSitio({ children }: { children: React.ReactNode }) {
  const { contacto } = await obtenerContenido();
  return (
    <>
      <BarraAviso />
      <Encabezado />
      <main className="flex-1">{children}</main>
      <PiePagina contacto={contacto} />
      <BotonWhatsApp numero={contacto.whatsapp} />
    </>
  );
}
