'use client';

import { useState, type ChangeEvent } from 'react';
import type { ImagenProducto, Producto } from '@/lib/api/tipos';
import { armarUrlImagen, obtenerImagenesEnOrden } from '@/lib/imagenes';
import { moverElemento } from '@/lib/admin/contenido-admin';
import { useAvisoCambios } from '@/lib/admin/cambios-sin-guardar';
import { useAccionAdmin } from '@/lib/admin/datos';
import { ErrorDeSesion, pedirAdmin } from '@/lib/admin/cliente-admin';
import { describirError } from '@/lib/admin/errores';
import {
  calcularLugaresLibres,
  describirSobrantes,
  describirSubida,
  MAXIMO_FOTOS,
  prepararFoto,
  repartirFotos,
  type FotoElegida,
  type FotoFallida,
} from '@/lib/admin/fotos-admin';
import { crearIdUnico } from '@/lib/admin/id-unico';
import { AvisoError, ESTILOS_ADMIN } from '../comunes';
import { ESTILO_TARJETA } from './campo';

type Props = { producto: Producto; alCambiar: (producto: Producto) => void };
type PropsFoto = Props & { imagen: ImagenProducto; ids: string[]; indice: number };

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
            className={ESTILOS_ADMIN.botonFlecha}
          >
            ←
          </button>
          <button
            type="button"
            aria-label="Mover a la derecha"
            disabled={enCurso || indice === ids.length - 1}
            onClick={() => mover(indice + 1)}
            className={ESTILOS_ADMIN.botonFlecha}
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
            className={ESTILOS_ADMIN.botonTexto}
          >
            Hacer principal
          </button>
        )}
        <button type="button" disabled={enCurso} onClick={eliminar} className={`w-full ${ESTILOS_ADMIN.botonPeligro}`}>
          Eliminar
        </button>
      </div>
      <AvisoError mensaje={error} />
    </li>
  );
}

type Resumen = { subidas: number; fallidas: FotoFallida<File>[]; sobrantes: number };
type PropsResumen = { resumen: Resumen; alReintentar?: () => void };

/** Cuenta cómo terminó la subida: cuántas entraron, cuáles fallaron y por qué, con un botón para reintentar. */
function ResumenSubida({ resumen: { subidas, fallidas, sobrantes }, alReintentar }: PropsResumen) {
  const total = subidas + fallidas.length;
  const avisoSobrantes = describirSobrantes(sobrantes);
  return (
    <div className="mt-3 flex flex-col items-start gap-2 text-sm">
      {total > 0 && (
        <p role="status" className="font-semibold text-texto">
          {describirSubida(subidas, total)}
        </p>
      )}
      {avisoSobrantes && <p className="text-texto-suave">{avisoSobrantes}</p>}
      {fallidas.length > 0 && (
        <ul role="alert" className="flex w-full flex-col gap-2 text-oferta">
          {fallidas.map(({ id, archivo, motivo }) => (
            <li key={id} className="break-words">
              {motivo.includes(archivo.name) ? motivo : `"${archivo.name}": ${motivo}`}
            </li>
          ))}
        </ul>
      )}
      {alReintentar && (
        <button type="button" onClick={alReintentar} className={ESTILOS_ADMIN.botonSecundario}>
          Reintentar
        </button>
      )}
    </div>
  );
}

type PropsBoton = {
  texto: string;
  ocupado: boolean;
  /** Abre directo la cámara trasera en vez del selector de fotos; solo tiene efecto en el celular. */
  conCamara?: boolean;
  alElegir: (evento: ChangeEvent<HTMLInputElement>) => void;
};

/** Botón para elegir varias fotos o sacar una. */
function BotonFotos({ texto, ocupado, conCamara = false, alElegir }: PropsBoton) {
  return (
    <label className={`cursor-pointer ${ESTILOS_ADMIN.botonSecundario} ${ocupado ? 'opacity-50' : ''}`}>
      {texto}
      <input
        type="file"
        multiple={!conCamara}
        accept="image/*"
        capture={conCamara ? 'environment' : undefined}
        disabled={ocupado}
        onChange={alElegir}
        className="sr-only"
      />
    </label>
  );
}

/** Sección de fotos del editor: subir varias, ordenar, elegir la principal y borrar. */
export function SeccionFotos({ producto, alCambiar }: Props) {
  const { ejecutar } = useAccionAdmin();
  const [progreso, setProgreso] = useState<string | null>(null);
  const [resumen, setResumen] = useState<Resumen | null>(null);
  const [claveInput, setClaveInput] = useState(0);

  const imagenes = obtenerImagenesEnOrden(producto);
  const ids = imagenes.map((imagen) => imagen.id);
  const lugaresLibres = calcularLugaresLibres(imagenes.length);
  const subiendo = progreso !== null;
  const reintentables = resumen?.fallidas.filter((fallida) => fallida.reintentable) ?? [];

  /** Sube una foto y agrega el resultado al producto. */
  async function subirFoto({ id, archivo }: FotoElegida<File>) {
    const formulario = new FormData();
    formulario.append('id', id);
    formulario.append('archivo', archivo);
    formulario.append('textoAlternativo', producto.nombre.slice(0, 160));
    const resultado = await ejecutar(() =>
      pedirAdmin<Producto>(`/admin/productos/${producto.id}/imagenes`, { metodo: 'POST', cuerpo: formulario }),
    );
    if (resultado.ok) alCambiar(resultado.valor);
    return resultado;
  }

  /** Achica y sube las fotos de a una; si una falla, sigue con las demás. Si venció la sesión se detiene (el panel lleva al login). */
  async function subirFotos(elegidas: FotoElegida<File>[]) {
    const { aSubir, rechazadas, sobrantes } = repartirFotos(elegidas, lugaresLibres);
    const fallidas = [...rechazadas];
    let guardadas = ids;
    setResumen(null);
    for (const [indice, foto] of aSubir.entries()) {
      setProgreso(`Subiendo ${indice + 1} de ${aSubir.length}…`);
      const preparada = await prepararFoto(foto.archivo);
      if (!preparada.lista) {
        fallidas.push({ ...foto, motivo: preparada.motivo, reintentable: false });
        continue;
      }
      const resultado = await subirFoto({ id: foto.id, archivo: preparada.archivo });
      if (resultado.ok) {
        guardadas = obtenerImagenesEnOrden(resultado.valor).map((imagen) => imagen.id);
        continue;
      }
      if (resultado.error instanceof ErrorDeSesion) {
        setProgreso(null);
        return;
      }
      fallidas.push({ ...foto, motivo: describirError(resultado.error), reintentable: true });
    }
    setProgreso(null);
    // Si se perdió la respuesta de una foto pero la API la guardó, aparece en el producto: no es una falla
    const pendientes = fallidas.filter(({ id }) => !guardadas.includes(id));
    setResumen({ subidas: aSubir.length + rechazadas.length - pendientes.length, fallidas: pendientes, sobrantes });
  }

  /** Toma las fotos elegidas y limpia el campo, para que se puedan volver a elegir las mismas. */
  function alElegirFotos(evento: ChangeEvent<HTMLInputElement>) {
    const elegidas = Array.from(evento.target.files ?? [], (archivo) => ({ id: crearIdUnico(), archivo }));
    setClaveInput((actual) => actual + 1);
    if (elegidas.length > 0) void subirFotos(elegidas);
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
        <div key={claveInput} className="flex flex-wrap gap-3">
          <BotonFotos texto={progreso ?? 'Elegir de la galería'} ocupado={subiendo} alElegir={alElegirFotos} />
          {/* Solo donde se maneja con el dedo: en la compu "capture" no hace nada y serían dos botones iguales */}
          <div className="hidden pointer-coarse:block">
            <BotonFotos texto="Sacar foto" ocupado={subiendo} conCamara alElegir={alElegirFotos} />
          </div>
        </div>
      ) : (
        <p className="text-sm text-texto-suave">Llegaste al máximo de {MAXIMO_FOTOS} fotos.</p>
      )}
      <p className="mt-2 text-xs text-texto-suave">JPG, PNG, WebP o HEIC. Las fotos grandes se achican solas antes de subir.</p>
      {resumen && (
        <ResumenSubida
          resumen={resumen}
          alReintentar={
            reintentables.length > 0 && lugaresLibres > 0 ? () => void subirFotos(reintentables) : undefined
          }
        />
      )}
    </section>
  );
}
