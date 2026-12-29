'use client';

import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { useCambiosSinGuardar } from '@/lib/admin/cambios-sin-guardar';
import { useSesion } from '@/lib/admin/sesion';
import { esEnlaceActivo } from '@/lib/admin/utilidades';
import { AvisoError } from './comunes';
import { EnlacePanel } from './enlace-panel';

const ENLACES_ADMIN = [
  { href: '/admin', texto: 'Inicio' },
  { href: '/admin/productos', texto: 'Productos' },
  { href: '/admin/escalas', texto: 'Escalas' },
  { href: '/admin/contenido', texto: 'Contenido' },
  { href: '/admin/planillas', texto: 'Excel' },
] as const;

const ESTILO_ENLACE =
  'flex min-h-11 items-center justify-center whitespace-nowrap rounded-xl px-3 transition md:min-h-0 md:rounded-full md:py-1.5';

/** Link que abre la tienda en otra pestaña. */
function EnlaceTienda({ className }: { className: string }) {
  return (
    <a href="/" target="_blank" rel="noopener noreferrer" className={className}>
      Ver tienda
    </a>
  );
}

/**
 * Encabezado del panel: secciones, usuario conectado y botón para salir.
 * En el celular las secciones van en una grilla de 3 × 2, para que se vean todas sin deslizar ni abrir un menú.
 */
export function EncabezadoAdmin({ email }: { email: string }) {
  const rutaActual = usePathname();
  const { salir } = useSesion();
  const { confirmarCierreDeSesion } = useCambiosSinGuardar();
  const [saliendo, setSaliendo] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /** Cierra la sesión de este dispositivo; si no hay conexión, avisa que sigue abierta. */
  async function cerrarSesion() {
    if (!confirmarCierreDeSesion()) return;
    setSaliendo(true);
    setError(null);
    try {
      await salir();
    } catch {
      setError('No pudimos cerrar la sesión: seguís conectado. Probá de nuevo cuando tengas señal.');
    } finally {
      setSaliendo(false);
    }
  }

  return (
    <header className="border-b border-borde bg-superficie">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
        <EnlacePanel href="/admin" className="font-titulos text-lg text-texto">
          Panel Alpi
        </EnlacePanel>
        <nav
          aria-label="Panel"
          className="order-last grid w-full grid-cols-3 gap-1 text-sm md:order-none md:flex md:w-auto md:flex-1"
        >
          {ENLACES_ADMIN.map((enlace) => {
            const activo = esEnlaceActivo(enlace.href, rutaActual);
            return (
              <EnlacePanel
                key={enlace.href}
                href={enlace.href}
                aria-current={activo ? 'page' : undefined}
                className={`${ESTILO_ENLACE} ${
                  activo
                    ? 'bg-acento-suave font-semibold text-acento-tinta'
                    : 'bg-fondo text-texto-suave hover:text-texto md:bg-transparent'
                }`}
              >
                {enlace.texto}
              </EnlacePanel>
            );
          })}
          <EnlaceTienda className={`${ESTILO_ENLACE} text-texto-suave underline md:hidden`} />
        </nav>
        <div className="flex shrink-0 items-center gap-3 text-sm">
          <span className="hidden text-texto-suave lg:inline">{email}</span>
          <EnlaceTienda className="hidden text-texto-suave underline hover:text-texto md:inline" />
          <button
            type="button"
            onClick={cerrarSesion}
            disabled={saliendo}
            className="min-h-11 px-2 font-semibold text-oferta hover:underline disabled:opacity-50"
          >
            Salir
          </button>
        </div>
        <AvisoError mensaje={error} />
      </div>
    </header>
  );
}
