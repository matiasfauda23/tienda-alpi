import Link from 'next/link';
import { IndicadorPedido } from '../pedido/indicador-pedido';
import { Logo } from '../ui/logo';
import { MenuCelular } from './menu-celular';

/** Secciones del menú principal. */
const ENLACES = [
  { href: '/productos', texto: 'Productos' },
  { href: '/#precios', texto: 'Precios por cantidad' },
  { href: '/condiciones', texto: 'Condiciones de venta' },
  { href: '/preguntas-frecuentes', texto: 'Preguntas frecuentes' },
] as const;

/** Encabezado con el logo, el acceso al pedido y el menú: a la vista en la compu y desplegable en el celular. */
export function Encabezado() {
  return (
    <header className="relative border-b border-borde bg-superficie">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 sm:px-6 menu:gap-6">
        <Link href="/" aria-label="Tienda Alpi, ir al inicio" className="shrink-0">
          <Logo />
        </Link>

        <nav aria-label="Principal" className="hidden min-w-0 flex-1 gap-6 text-[15px] font-medium menu:flex">
          {ENLACES.map((enlace) => (
            <Link key={enlace.href} href={enlace.href} className="whitespace-nowrap py-2 hover:text-acento">
              {enlace.texto}
            </Link>
          ))}
        </nav>

        <div className="ml-auto shrink-0">
          <IndicadorPedido />
        </div>
        <MenuCelular enlaces={ENLACES} />
      </div>
    </header>
  );
}
