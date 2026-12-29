import type { ReactNode } from 'react';

const SECCIONES = [
  { id: 'datos', texto: 'Datos' },
  { id: 'fotos', texto: 'Fotos' },
  { id: 'variantes', texto: 'Variantes' },
] as const;

type IdSeccion = (typeof SECCIONES)[number]['id'];

/** Índice que queda fijo arriba al bajar, para saltar entre las partes del editor. Solo en el celular. */
export function IndiceSecciones() {
  return (
    <nav
      aria-label="Partes del producto"
      className="sticky top-0 z-10 -mx-4 grid grid-cols-3 gap-1 border-b border-borde bg-fondo px-4 py-2 text-sm sm:-mx-6 sm:px-6 md:hidden"
    >
      {SECCIONES.map(({ id, texto }) => (
        <a
          key={id}
          href={`#${id}`}
          className="flex min-h-11 items-center justify-center rounded-xl border border-borde bg-superficie font-semibold text-texto"
        >
          {texto}
        </a>
      ))}
    </nav>
  );
}

/** Parte del editor a la que lleva el índice; deja lugar arriba para que el índice no tape el título. */
export function ParteDelProducto({ id, children }: { id: IdSeccion; children: ReactNode }) {
  return (
    <div id={id} className="scroll-mt-20 md:scroll-mt-4">
      {children}
    </div>
  );
}
