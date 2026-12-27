'use client';

import { useState, type ChangeEvent } from 'react';
import type { ImagenProducto, Producto } from '@/lib/api/tipos';
import { armarUrlImagen, obtenerImagenesEnOrden } from '@/lib/imagenes';
import { pedirAdmin } from '@/lib/admin/cliente-admin';
import { moverElemento } from '@/lib/admin/contenido-admin';
import { useAvisoCambios } from '@/lib/admin/cambios-sin-guardar';
import { useAccionAdmin } from '@/lib/admin/datos';
import { calcularLugaresLibres, MAXIMO_FOTOS, validarFoto } from '@/lib/admin/fotos-admin';
import { AvisoError, ESTILOS_ADMIN } from '../comunes';
import { ESTILO_TARJETA } from './campo';

type Props = { producto: Producto; alCambiar: (producto: Producto) => void };
type PropsFoto = Props & { imagen: ImagenProducto; ids: string[]; indice: number };

const ESTILO_FLECHA = 'rounded border border-borde px-2 py-0.5 text-sm hover:border-acento disabled:opacity-30';

/** Una foto: miniatura, texto alternativo, principal, orden y borrado. */
function TarjetaFoto({ producto, imagen, ids, indice, alCambiar }: PropsFoto) {
  const [texto, setTexto] = useState(imagen.textoAlternativo);
  const { ejecutar, enCurso, error } = useAccionAdmin();
  const ruta = `/admin/productos/${producto.id}/imagenes`;
  const cambioElTexto = texto.trim() !== imagen.textoAlternativo;
  useAvisoCambios(cambioElTexto, { tieneBorrador: false });

  /** Ejecuta un cambio y actualiza el producto con la respuesta de la API. */
  async function aplicar(accion: () => Promise<Producto>) {
    const resultado = await ejecutar(accion);
    if (resultado.ok) alCambiar(resultado.valor);
  }

  /** Mueve la foto una posición y guarda el nuevo orden completo. */
  function mover(destino: number) {
    const nuevosIds = moverElemento(ids, indice, destino);
    aplicar(() => pedirAdmin<Producto>(`${ruta}/orden`, { metodo: 'PUT', cuerpo: { ids: nuevosIds } }));
  }

  /** Pide confirmación y borra la foto. */
  function eliminar() {
    if (!window.confirm('¿Eliminar esta foto? No se puede deshacer.')) return;
    aplicar(() => pedirAdmin<Producto>(`${ruta}/${imagen.id}`, { metodo: 'DELETE' }));
  }

  return (
    <li className="flex flex-col gap-2 rounded-xl border border-borde bg-fondo p-3">
      <div className="relative">
        {/* Cloudinary ya entrega la miniatura optimizada: no hace falta next/image */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={armarUrlImagen(imagen.url, { ancho: 320, alto: 320, recorte: 'fill' })}
          alt={imagen.textoAlternativo || producto.nombre}
          className="aspect-square w-full rounded-lg object-cover"
          loading="lazy"
        />
        {imagen.esPrincipal && (
          <span className="absolute left-2 top-2 rounded-full bg-acento px-2 py-0.5 text-xs font-semibold text-white">
            Principal
          </span>
        )}
      </div>

      <label className="flex flex-col gap-1 text-xs font-semibold text-texto-suave">
        Texto alternativo
        <input
          value={texto}
          maxLength={160}
          onChange={(evento) => setTexto(evento.target.value)}
          placeholder="Qué se ve en la foto"
          className={ESTILOS_ADMIN.campo}
        />
      </label>
      {cambioElTexto && (
        <button
          type="button"
          disabled={enCurso}
          onClick={() =>
            aplicar(() =>
              pedirAdmin<Producto>(`${ruta}/${imagen.id}`, {
                metodo: 'PATCH',
                cuerpo: { textoAlternativo: texto.trim() },
              }),
            )
          }
          className={ESTILOS_ADMIN.botonSecundario}
        >
          Guardar texto
        </button>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1">
          <button
            type="button"
            aria-label="Mover a la izquierda"
            disabled={enCurso || indice === 0}
            onClick={() => mover(indice - 1)}
            className={ESTILO_FLECHA}
          >
            ←
          </button>
          <button
            type="button"
            aria-label="Mover a la derecha"
            disabled={enCurso || indice === ids.length - 1}
            onClick={() => mover(indice + 1)}
            className={ESTILO_FLECHA}
          >
            →
          </button>
        </div>
        {!imagen.esPrincipal && (
          <button
            type="button"
            disabled={enCurso}
            onClick={() =>
              aplicar(() =>
                pedirAdmin<Producto>(`${ruta}/${imagen.id}`, { metodo: 'PATCH', cuerpo: { esPrincipal: true } }),
              )
            }
            className="text-xs font-semibold text-acento-oscuro hover:underline disabled:opacity-50"
          >
            Hacer principal
          </button>
        )}
        <button type="button" disabled={enCurso} onClick={eliminar} className={ESTILOS_ADMIN.botonPeligro}>
          Eliminar
        </button>
      </div>
      <AvisoError mensaje={error} />
    </li>
  );
}

/** Sección de fotos del editor: subir varias, ordenar, elegir la principal y borrar. */
export function SeccionFotos({ producto, alCambiar }: Props) {
  const { ejecutar, enCurso, error } = useAccionAdmin();
  const [progreso, setProgreso] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [claveInput, setClaveInput] = useState(0);

  const imagenes = obtenerImagenesEnOrden(producto);
  const ids = imagenes.map((imagen) => imagen.id);
  const lugaresLibres = calcularLugaresLibres(imagenes.length);

  /** Valida las fotos elegidas y las sube de a una, mostrando el progreso. */
  async function alElegirFotos(evento: ChangeEvent<HTMLInputElement>) {
    const elegidas = Array.from(evento.target.files ?? []);
    setClaveInput((actual) => actual + 1);
    if (elegidas.length === 0) return;

    const problema = elegidas.map(validarFoto).find((mensaje) => mensaje !== null);
    if (problema) {
      setAviso(problema);
      return;
    }
    const aSubir = elegidas.slice(0, lugaresLibres);
    setAviso(
      aSubir.length < elegidas.length
        ? `Solo se subirán ${aSubir.length}: un producto puede tener hasta ${MAXIMO_FOTOS} fotos.`
        : null,
    );

    for (const [indice, archivo] of aSubir.entries()) {
      setProgreso(`Subiendo ${indice + 1} de ${aSubir.length}…`);
      const formulario = new FormData();
      formulario.append('archivo', archivo);
      formulario.append('textoAlternativo', producto.nombre.slice(0, 160));
      const resultado = await ejecutar(() =>
        pedirAdmin<Producto>(`/admin/productos/${producto.id}/imagenes`, { metodo: 'POST', cuerpo: formulario }),
      );
      if (!resultado.ok) break;
      alCambiar(resultado.valor);
    }
    setProgreso(null);
  }

  return (
    <section className={ESTILO_TARJETA}>
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-titulos text-xl text-texto">
          Fotos ({imagenes.length}/{MAXIMO_FOTOS})
        </h2>
        <p className="text-xs text-texto-suave">La principal es la que se ve en el catálogo.</p>
      </div>

      {imagenes.length === 0 ? (
        <p className="mb-4 text-sm text-texto-suave">
          Todavía no tiene fotos: en la tienda se muestra una ilustración de su categoría.
        </p>
      ) : (
        <ul className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {imagenes.map((imagen, indice) => (
            <TarjetaFoto
              key={imagen.id}
              producto={producto}
              imagen={imagen}
              ids={ids}
              indice={indice}
              alCambiar={alCambiar}
            />
          ))}
        </ul>
      )}

      {lugaresLibres > 0 ? (
        <label className={`inline-block cursor-pointer ${ESTILOS_ADMIN.botonSecundario} ${enCurso ? 'opacity-50' : ''}`}>
          {progreso ?? '+ Subir fotos'}
          <input
            key={claveInput}
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp,image/avif,image/heic,image/heif,.heic,.heif"
            disabled={enCurso}
            onChange={alElegirFotos}
            className="sr-only"
          />
        </label>
      ) : (
        <p className="text-sm text-texto-suave">Llegaste al máximo de {MAXIMO_FOTOS} fotos.</p>
      )}
      <p className="mt-2 text-xs text-texto-suave">JPG, PNG, WebP o HEIC, hasta 10 MB cada una.</p>
      <AvisoError mensaje={aviso ?? error} />
    </section>
  );
}
