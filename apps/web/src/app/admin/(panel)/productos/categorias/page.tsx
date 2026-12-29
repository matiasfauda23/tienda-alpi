import type { Metadata } from 'next';
import { EnlacePanel } from '@/componentes/admin/enlace-panel';
import { GestorCategorias } from '@/componentes/admin/gestor-categorias';

export const metadata: Metadata = { title: 'Categorías' };

/** Página del panel para administrar las categorías. */
export default function PaginaCategoriasAdmin() {
  return (
    <>
      <EnlacePanel href="/admin/productos" className="inline-flex min-h-11 items-center text-sm text-texto-suave hover:text-texto">
        ← Productos
      </EnlacePanel>
      <h1 className="mb-2 mt-2 font-titulos text-3xl text-texto">Categorías</h1>
      <p className="mb-6 text-sm text-texto-suave">
        El orden define cómo aparecen en la tienda. Una categoría oculta no se muestra en los filtros.
      </p>
      <GestorCategorias />
    </>
  );
}

// El panel depende de la sesión del navegador: no se puede validar la navegación instantánea
export const instant = false;
