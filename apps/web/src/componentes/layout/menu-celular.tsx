'use client';

import Link from 'next/link';
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';

type Props = { enlaces: readonly { href: string; texto: string }[] };

/** Dibujo del botón: tres líneas si el menú está cerrado, una cruz si está abierto. */
function IconoMenu({ abierto }: { abierto: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <path d={abierto ? 'M6 6l12 12M18 6L6 18' : 'M4 7h16M4 12h16M4 17h16'} />
    </svg>
  );
}

/** Menú desplegable del sitio, para las pantallas donde los links no entran en el encabezado. */
export function MenuCelular({ enlaces }: Props) {
  const [abierto, setAbierto] = useState(false);
  const idPanel = useId();
  const refBoton = useRef<HTMLButtonElement>(null);
  const refPanel = useRef<HTMLElement>(null);

  /** Cierra el menú y devuelve el foco al botón, para no perder el lugar al navegar con teclado. */
  function cerrar() {
    setAbierto(false);
    refBoton.current?.focus({ preventScroll: true });
  }

  // Al abrir lleva el foco al primer link. Escape y el botón "atrás" se escuchan en toda la página
  useEffect(() => {
    if (!abierto) return;
    refPanel.current?.querySelector('a')?.focus({ preventScroll: true });
    const control = new AbortController();
    const { signal } = control;
    document.addEventListener('keydown', (evento) => evento.key === 'Escape' && cerrar(), { signal });
    window.addEventListener('popstate', () => setAbierto(false), { signal });
    return () => control.abort();
  }, [abierto]);

  /** Con Tab, el foco da la vuelta entre el botón y los links en vez de irse a la página tapada. */
  function retenerFoco(evento: KeyboardEvent) {
    if (!abierto || evento.key !== 'Tab') return;
    const ultimo = refPanel.current?.querySelector<HTMLElement>('li:last-child a');
    const [borde, destino] = evento.shiftKey ? [refBoton.current, ultimo] : [ultimo, refBoton.current];
    if (evento.target !== borde) return;
    evento.preventDefault();
    destino?.focus();
  }

  return (
    <div className="menu:hidden" onKeyDown={retenerFoco}>
      {/* Tapa toda la página: tocar afuera cierra el menú sin activar lo que haya debajo */}
      {abierto && <div data-bloquea-pagina onClick={cerrar} className="fixed inset-0 z-10 bg-texto/30" />}
      <button
        ref={refBoton}
        type="button"
        aria-expanded={abierto}
        aria-controls={idPanel}
        aria-label={abierto ? 'Cerrar menú' : 'Abrir menú'}
        onClick={() => (abierto ? cerrar() : setAbierto(true))}
        className="relative z-20 flex size-11 items-center justify-center rounded-full border border-borde bg-superficie text-texto transition hover:border-acento"
      >
        <IconoMenu abierto={abierto} />
      </button>
      <nav
        ref={refPanel}
        id={idPanel}
        aria-label="Principal"
        hidden={!abierto}
        className="absolute inset-x-0 top-full z-20 max-h-[60dvh] overflow-y-auto overscroll-contain border-y border-borde bg-superficie shadow-lg"
      >
        <ul className="px-4 py-2 sm:px-6">
          {enlaces.map((enlace) => (
            <li key={enlace.href} className="border-b border-borde last:border-b-0">
              <Link href={enlace.href} onClick={cerrar} className="flex min-h-12 items-center font-medium hover:text-acento">
                {enlace.texto}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
