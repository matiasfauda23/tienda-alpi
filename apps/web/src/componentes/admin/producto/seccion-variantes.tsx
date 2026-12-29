'use client';

import { useId, useState } from 'react';
import { Etiqueta } from '@/componentes/ui/etiqueta';
import type { Producto, Variante } from '@/lib/api/tipos';
import { formatearPrecio } from '@/lib/formato';
import { pedirAdmin } from '@/lib/admin/cliente-admin';
import { useAccionAdmin } from '@/lib/admin/datos';
import {
  convertirBorradorVariante,
  crearBorradorVariante,
  datosDeVariante,
  diferencias,
  hayErrores,
  validarBorradorVariante,
  type BorradorVariante,
} from '@/lib/admin/formulario-producto';
import { crearBorradorPreciosFijos } from '@/lib/admin/precios-fijos';
import { useBorrador } from '@/lib/admin/use-borrador';
import { AvisoBorrador, MENSAJE_DESCARTAR } from '../aviso-borrador';
import { AvisoError, ESTILOS_ADMIN } from '../comunes';
import { ESTILO_TARJETA } from './campo';
import { CamposVariante } from './campos-variante';
import { EditorPreciosFijos } from './editor-precios-fijos';

type Props = { producto: Producto; alCambiar: (producto: Producto) => void };

type PropsResumen = {
  variante: Variante;
  abierta: boolean;
  sinGuardar: boolean;
  idContenido: string;
  alAlternar: () => void;
};

/** Renglón que resume una variante y la abre o la cierra. Solo en el celular: en la compu están todas abiertas. */
function ResumenVariante({ variante, abierta, sinGuardar, idContenido, alAlternar }: PropsResumen) {
  return (
    <button
      type="button"
      onClick={alAlternar}
      aria-expanded={abierta}
      aria-controls={idContenido}
      className="flex min-h-11 w-full items-center justify-between gap-3 text-left md:hidden"
    >
      <span className="min-w-0">
        <span className="block break-words font-semibold text-texto">{variante.nombre}</span>
        <span className="block text-sm text-texto-suave">
          {formatearPrecio(variante.precio)} · Stock {variante.stock}
        </span>
      </span>
      <span className="flex shrink-0 items-center gap-2">
        {sinGuardar && <Etiqueta tono="oferta">Sin guardar</Etiqueta>}
        <span aria-hidden="true" className={`text-xl text-texto-suave transition ${abierta ? 'rotate-180' : ''}`}>
          ⌄
        </span>
      </span>
    </button>
  );
}

/** Una variante existente: se edita en el lugar y se guarda solo lo que cambió. */
function FilaVariante({ producto, variante, alCambiar }: Props & { variante: Variante }) {
  const edicion = useBorrador({ formulario: 'variante', id: variante.id, original: crearBorradorVariante(variante) });
  const borrador = edicion.valor;
  // Vive acá, y no en la tabla, para que la marca "Sin guardar" lo siga aunque la tabla esté cerrada
  const edicionPrecios = useBorrador({
    formulario: 'precios-fijos',
    id: variante.id,
    original: crearBorradorPreciosFijos(variante),
    modelo: {},
  });
  const [mostrarErrores, setMostrarErrores] = useState(false);
  const [guardado, setGuardado] = useState(false);
  const preciosSinGuardar = edicionPrecios.hayCambios || edicionPrecios.hayPregunta;
  const esUnica = producto.variantes.length === 1;
  // Si quedaron precios por escala sin guardar, la tabla arranca abierta para que se vean
  const [verPrecios, setVerPrecios] = useState(preciosSinGuardar);
  // En el celular arranca plegada, salvo que sea la única o haya algo recuperado que Marce tenga que ver
  const [abierta, setAbierta] = useState(esUnica || edicion.recuperado || edicion.hayPregunta || preciosSinGuardar);
  const idContenido = useId();
  const { ejecutar, enCurso, error } = useAccionAdmin();
  const errores = validarBorradorVariante(borrador);
  const { hayCambios } = edicion;
  const ruta = `/admin/productos/${producto.id}/variantes/${variante.id}`;

  // Si quedó como única se abre, y sigue abierta aunque después se agregue otra
  if (esUnica && !abierta) setAbierta(true);

  /** Actualiza el borrador y borra el aviso de "guardado". */
  function cambiar(nuevo: BorradorVariante) {
    edicion.cambiar(nuevo);
    setGuardado(false);
  }

  /** Valida y guarda solo los campos que cambiaron. */
  async function guardar() {
    setMostrarErrores(true);
    if (hayErrores(errores)) return;
    const cambios = diferencias(datosDeVariante(variante), convertirBorradorVariante(borrador));
    const resultado = await ejecutar(() => pedirAdmin<Producto>(ruta, { metodo: 'PATCH', cuerpo: cambios }));
    if (resultado.ok) {
      const guardada = resultado.valor.variantes.find((actual) => actual.id === variante.id) ?? variante;
      edicion.confirmarGuardado(crearBorradorVariante(guardada));
      alCambiar(resultado.valor);
      setMostrarErrores(false);
      setGuardado(true);
    } else {
      setAbierta(true); // Por si se plegó mientras guardaba: el error tiene que verse
    }
  }

  /** Pide confirmación, elimina la variante y trae el producto actualizado. */
  async function eliminar() {
    if (!window.confirm(`¿Eliminar la variante "${variante.nombre}" (${variante.sku})?`)) return;
    const resultado = await ejecutar(async () => {
      await pedirAdmin<null>(ruta, { metodo: 'DELETE' });
      return pedirAdmin<Producto>(`/admin/productos/${producto.id}`);
    });
    if (!resultado.ok) {
      setAbierta(true);
      return;
    }
    edicion.descartar();
    alCambiar(resultado.valor);
  }

  if (edicion.hayPregunta) {
    return (
      <li className={ESTILO_TARJETA}>
        <h3 className="mb-3 font-semibold text-texto">{variante.nombre}</h3>
        <AvisoBorrador borrador={edicion} />
      </li>
    );
  }

  return (
    <li className={ESTILO_TARJETA}>
      {!esUnica && (
        <ResumenVariante
          variante={variante}
          abierta={abierta}
          sinGuardar={hayCambios || preciosSinGuardar}
          idContenido={idContenido}
          alAlternar={() => setAbierta(!abierta)}
        />
      )}
      {/* Plegada se oculta pero no se desmonta: así no se pierde lo escrito ni el aviso de cambios sin guardar */}
      <div id={idContenido} className={`${esUnica ? '' : 'mt-4 md:mt-0'} ${abierta ? '' : 'hidden md:block'}`}>
        <AvisoBorrador borrador={edicion} />
        <CamposVariante borrador={borrador} errores={mostrarErrores ? errores : {}} alCambiar={cambiar} />
        <div className="mt-4 flex flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={guardar}
            disabled={!hayCambios || enCurso}
            className={ESTILOS_ADMIN.botonPrimario}
          >
            Guardar variante
          </button>
          <button
            type="button"
            onClick={() => setVerPrecios(!verPrecios)}
            aria-expanded={verPrecios}
            className={ESTILOS_ADMIN.botonTexto}
          >
            {verPrecios
              ? 'Ocultar precios por escala'
              : `Precios por escala${variante.preciosFijos.length > 0 ? ` (${variante.preciosFijos.length} fijos)` : ''}`}
          </button>
          {guardado && (
            <p role="status" className="text-sm text-acento-oscuro">
              Cambios guardados.
            </p>
          )}
          <button
            type="button"
            onClick={eliminar}
            disabled={enCurso || esUnica}
            title={esUnica ? 'Un producto necesita al menos una variante.' : undefined}
            className={`ml-auto ${ESTILOS_ADMIN.botonPeligro}`}
          >
            Eliminar
          </button>
        </div>
        <AvisoError mensaje={error} />
        {verPrecios && (
          <EditorPreciosFijos producto={producto} variante={variante} edicion={edicionPrecios} alCambiar={alCambiar} />
        )}
      </div>
    </li>
  );
}

/** Formulario desplegable para agregar una variante al producto. */
function NuevaVariante({ producto, alCambiar }: Props) {
  const edicion = useBorrador({
    formulario: 'variante-nueva',
    id: producto.id,
    original: crearBorradorVariante(undefined, producto.variantes.length),
  });
  const borrador = edicion.valor;
  const [abierta, setAbierta] = useState(edicion.recuperado || edicion.hayPregunta);
  const [mostrarErrores, setMostrarErrores] = useState(false);
  const { ejecutar, enCurso, error } = useAccionAdmin();
  const errores = validarBorradorVariante(borrador);

  /** Valida y crea la variante; si sale bien, cierra el formulario. */
  async function crear() {
    setMostrarErrores(true);
    if (hayErrores(errores)) return;
    const resultado = await ejecutar(() =>
      pedirAdmin<Producto>(`/admin/productos/${producto.id}/variantes`, {
        metodo: 'POST',
        cuerpo: convertirBorradorVariante(borrador),
      }),
    );
    if (resultado.ok) {
      alCambiar(resultado.valor);
      cerrar();
    }
  }

  /** Si hay algo escrito, pregunta antes de cerrar. */
  function cancelar() {
    if (!edicion.hayCambios || window.confirm(MENSAJE_DESCARTAR)) cerrar();
  }

  /** Cierra el formulario y descarta lo escrito. */
  function cerrar() {
    edicion.descartar();
    setAbierta(false);
    setMostrarErrores(false);
  }

  if (!abierta) {
    return (
      <button type="button" onClick={() => setAbierta(true)} className={`self-start ${ESTILOS_ADMIN.botonSecundario}`}>
        + Agregar variante
      </button>
    );
  }

  if (edicion.hayPregunta) return <AvisoBorrador borrador={edicion} />;

  return (
    // Bloqueado mientras se crea: al terminar se cierra, y lo que se escribiera en ese momento se perdería
    <fieldset disabled={enCurso} className={`min-w-0 ${ESTILO_TARJETA} border-acento`}>
      <h3 className="mb-3 font-semibold text-texto">Nueva variante</h3>
      <AvisoBorrador borrador={edicion} />
      <CamposVariante borrador={borrador} errores={mostrarErrores ? errores : {}} alCambiar={edicion.cambiar} />
      <div className="mt-4 flex gap-3">
        <button type="button" onClick={crear} className={ESTILOS_ADMIN.botonPrimario}>
          {enCurso ? 'Creando…' : 'Crear variante'}
        </button>
        <button type="button" onClick={cancelar} className={ESTILOS_ADMIN.botonSecundario}>
          Cancelar
        </button>
      </div>
      <AvisoError mensaje={error} />
    </fieldset>
  );
}

/** Sección de variantes del editor: las existentes y el alta de nuevas. */
export function SeccionVariantes({ producto, alCambiar }: Props) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="font-titulos text-2xl text-texto">Variantes ({producto.variantes.length})</h2>
      <ul className="flex flex-col gap-4">
        {producto.variantes.map((variante) => (
          <FilaVariante key={variante.id} producto={producto} variante={variante} alCambiar={alCambiar} />
        ))}
      </ul>
      <NuevaVariante producto={producto} alCambiar={alCambiar} />
    </section>
  );
}
