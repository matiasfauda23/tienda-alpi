'use client';

import Image from 'next/image';
import { useState } from 'react';
import { IlustracionProducto } from '@/componentes/ui/ilustracion-producto';
import type { Producto } from '@/lib/api/tipos';
import { obtenerImagenesParaMostrar } from '@/lib/imagenes';

const ESTILO_MARCO = 'aspect-square w-full overflow-hidden rounded-3xl border border-borde';

/** Foto grande del producto y miniaturas para cambiarla; sin fotos, muestra la ilustración. */
export function GaleriaProducto({ producto }: { producto: Producto }) {
  const imagenes = obtenerImagenesParaMostrar(producto);
  const [indice, setIndice] = useState(0);

  if (imagenes.length === 0) {
    return <IlustracionProducto categoria={producto.categoria.slug} className={ESTILO_MARCO} />;
  }

  const actual = imagenes[Math.min(indice, imagenes.length - 1)];
  return (
    <div className="flex flex-col gap-3">
      <div className={`relative bg-superficie ${ESTILO_MARCO}`}>
        <Image
          key={actual.id}
          src={actual.url}
          alt={actual.textoAlternativo || producto.nombre}
          fill
          sizes="(min-width: 768px) 50vw, 100vw"
          loading={indice === 0 ? 'eager' : 'lazy'}
          fetchPriority={indice === 0 ? 'high' : 'auto'}
          className="object-cover"
        />
      </div>
      {imagenes.length > 1 && (
        <ul className="grid grid-cols-5 gap-2" aria-label="Fotos del producto">
          {imagenes.map((imagen, posicion) => (
            <li key={imagen.id}>
              <button
                type="button"
                onClick={() => setIndice(posicion)}
                aria-label={`Ver foto ${posicion + 1} de ${imagenes.length}`}
                aria-current={posicion === indice}
                className={`relative block aspect-square w-full overflow-hidden rounded-xl border-2 transition ${
                  posicion === indice ? 'border-acento' : 'border-transparent opacity-70 hover:opacity-100'
                }`}
              >
                <Image src={imagen.url} alt="" fill sizes="96px" className="object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
