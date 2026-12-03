import type { Metadata } from 'next';
import Link from 'next/link';
import { Encabezado } from '@/componentes/layout/encabezado';

export const metadata: Metadata = { title: 'Página no encontrada' };

/** Página para direcciones que no existen, con el encabezado para seguir navegando. */
export default function NoEncontrado() {
  return (
    <>
      <Encabezado />
      <main className="mx-auto flex max-w-xl flex-1 flex-col items-center justify-center gap-4 px-4 py-20 text-center">
        <p className="text-sm font-semibold tracking-widest text-acento uppercase">Error 404</p>
        <h1 className="font-titulos text-3xl text-texto sm:text-4xl">No encontramos esta página</h1>
        <p className="text-texto-suave">Puede que el link esté mal escrito o que el producto ya no esté disponible.</p>
        <div className="mt-2 flex flex-wrap justify-center gap-3">
          <Link
            href="/productos"
            className="inline-flex h-12 items-center rounded-full bg-acento px-7 font-semibold text-white hover:bg-acento-oscuro"
          >
            Ver productos
          </Link>
          <Link
            href="/"
            className="inline-flex h-12 items-center rounded-full border border-texto px-7 font-semibold hover:bg-superficie"
          >
            Ir al inicio
          </Link>
        </div>
      </main>
    </>
  );
}
