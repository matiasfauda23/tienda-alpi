'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useTransition, type FormEvent } from 'react';
import type { Categoria, Producto } from '@/lib/api/tipos';
import { pedirAdmin } from '@/lib/admin/cliente-admin';
import { ordenarCategorias } from '@/lib/admin/categorias-admin';
import { useAccionAdmin, useDatosAdmin } from '@/lib/admin/datos';
import {
  convertirBorradorProducto,
  convertirBorradorVariante,
  crearBorradorProducto,
  crearBorradorVariante,
  encontrarSkuRepetido,
  hayErrores,
  validarBorradorProducto,
  validarBorradorVariante,
  type BorradorVariante,
} from '@/lib/admin/formulario-producto';
import { useBorrador } from '@/lib/admin/use-borrador';
import { AvisoBorrador, MENSAJE_DESCARTAR } from '../aviso-borrador';
import { AvisoError, CargandoAdmin, ErrorDeCarga, ESTILOS_ADMIN } from '../comunes';
import { ESTILO_TARJETA } from './campo';
import { CamposProducto } from './campos-producto';
import { CamposVariante } from './campos-variante';

const FORMULARIO_VACIO = { producto: crearBorradorProducto(), variantes: [crearBorradorVariante()] };

/** Alta de un producto con una o más variantes; al crearlo, abre su página de edición. */
export function FormularioNuevoProducto() {
  const router = useRouter();
  const { carga, recargar } = useDatosAdmin<Categoria[]>('/admin/categorias');
  const { ejecutar, enCurso, error } = useAccionAdmin();
  const borrador = useBorrador({ formulario: 'producto-nuevo', original: FORMULARIO_VACIO });
  const { producto, variantes } = borrador.valor;
  const [mostrarErrores, setMostrarErrores] = useState(false);
  const [abriendo, iniciarApertura] = useTransition();
  // Bloqueado desde que se manda hasta que abre el producto: lo que se escribiera en ese momento se perdería
  const bloqueado = enCurso || abriendo;

  if (carga.estado === 'cargando') return <CargandoAdmin />;
  if (carga.estado === 'error') return <ErrorDeCarga mensaje={carga.mensaje} alReintentar={recargar} />;

  const categorias = ordenarCategorias(carga.datos);
  if (categorias.length === 0) {
    return (
      <p className="text-texto-suave">
        Primero creá una categoría en{' '}
        <Link href="/admin/productos/categorias" className="underline">
          Categorías
        </Link>
        .
      </p>
    );
  }

  const erroresProducto = validarBorradorProducto(producto);
  const erroresVariantes = variantes.map(validarBorradorVariante);
  const skuRepetido = encontrarSkuRepetido(variantes);

  /** Cambia la lista de variantes manteniendo los datos del producto. */
  function cambiarVariantes(nuevas: BorradorVariante[]) {
    borrador.cambiar({ producto, variantes: nuevas });
  }

  /** Cambia una variante del formulario por su posición. */
  function cambiarVariante(indice: number, nueva: BorradorVariante) {
    cambiarVariantes(variantes.map((actual, i) => (i === indice ? nueva : actual)));
  }

  /** Al cancelar, pregunta si hay algo escrito y descarta el borrador; con el alta en marcha no hace nada. */
  function cancelar(evento: { preventDefault: () => void }) {
    const seQueda = bloqueado || (borrador.hayCambios && !window.confirm(MENSAJE_DESCARTAR));
    if (seQueda) evento.preventDefault();
    else borrador.descartar();
  }

  /** Valida todo y crea el producto; si sale bien, abre la pantalla de edición. */
  async function crear(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setMostrarErrores(true);
    if (hayErrores(erroresProducto) || erroresVariantes.some(hayErrores) || skuRepetido) return;
    const resultado = await ejecutar(() =>
      pedirAdmin<Producto>('/admin/productos', {
        metodo: 'POST',
        cuerpo: { ...convertirBorradorProducto(producto), variantes: variantes.map(convertirBorradorVariante) },
      }),
    );
    if (!resultado.ok) return;
    borrador.descartar();
    setMostrarErrores(false);
    iniciarApertura(() => router.replace(`/admin/productos/${resultado.valor.id}`));
  }

  return (
    <form onSubmit={crear}>
      <fieldset disabled={bloqueado} className="flex min-w-0 flex-col gap-6">
        <AvisoBorrador borrador={borrador} />
        <section className={ESTILO_TARJETA}>
          <h2 className="mb-4 font-titulos text-xl text-texto">Datos del producto</h2>
          <CamposProducto
            borrador={producto}
            errores={mostrarErrores ? erroresProducto : {}}
            categorias={categorias}
            alCambiar={(nuevo) => borrador.cambiar({ producto: nuevo, variantes })}
          />
        </section>

        <section className="flex flex-col gap-4">
          <h2 className="font-titulos text-xl text-texto">Variantes</h2>
          <p className="-mt-2 text-sm text-texto-suave">
            Cada color o modelo es una variante, con su propio precio y stock. Si hay uno solo, llamalo "Único".
          </p>
          {variantes.map((variante, indice) => (
            <div key={indice} className={ESTILO_TARJETA}>
              <CamposVariante
                borrador={variante}
                errores={mostrarErrores ? erroresVariantes[indice] : {}}
                alCambiar={(nueva) => cambiarVariante(indice, nueva)}
              />
              {variantes.length > 1 && (
                <button
                  type="button"
                  onClick={() => cambiarVariantes(variantes.filter((_, i) => i !== indice))}
                  className={`mt-3 ${ESTILOS_ADMIN.botonPeligro}`}
                >
                  Quitar esta variante
                </button>
              )}
            </div>
          ))}
          {variantes.length < 50 && (
            <button
              type="button"
              onClick={() => cambiarVariantes([...variantes, crearBorradorVariante(undefined, variantes.length)])}
              className={`self-start ${ESTILOS_ADMIN.botonSecundario}`}
            >
              + Agregar otra variante
            </button>
          )}
        </section>

        {mostrarErrores && skuRepetido && <AvisoError mensaje={`El SKU ${skuRepetido} está repetido.`} />}
        {mostrarErrores && (hayErrores(erroresProducto) || erroresVariantes.some(hayErrores)) && (
          <AvisoError mensaje="Revisá los campos marcados en rojo." />
        )}
        <AvisoError mensaje={error} />

        <div className="flex gap-3">
          <button type="submit" className={ESTILOS_ADMIN.botonPrimario}>
            {bloqueado ? 'Creando…' : 'Crear producto'}
          </button>
          <Link
            href="/admin/productos"
            onNavigate={cancelar}
            aria-disabled={bloqueado}
            className={`${ESTILOS_ADMIN.botonSecundario} aria-disabled:opacity-50`}
          >
            Cancelar
          </Link>
        </div>
      </fieldset>
    </form>
  );
}
