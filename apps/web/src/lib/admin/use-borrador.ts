'use client';

import { useRef, useState } from 'react';
import {
  armarClaveBorrador,
  borrarBorrador,
  decidirRecuperacion,
  guardarBorrador,
  leerBorrador,
  obtenerAlmacen,
  serializar,
  type Recuperacion,
} from './borradores';
import { useAvisoCambios } from './cambios-sin-guardar';
import { useSesion } from './sesion';

type Opciones<T> = {
  /** Nombre del formulario y, si edita un registro, su id: juntos identifican el borrador. */
  formulario: string;
  id?: string;
  /** Valor sin cambios: lo que está guardado en la tienda, o el formulario vacío si es un alta. */
  original: T;
  /** Ejemplo de la forma del valor, para descartar borradores rotos (por defecto, el original). */
  modelo?: unknown;
};

/** Devuelve la clave del borrador de un formulario para el administrador que inició sesión. */
function useClaveBorrador(formulario: string, id?: string): string {
  const { sesion } = useSesion();
  return armarClaveBorrador(sesion.estado === 'activa' ? sesion.administrador.id : '', formulario, id);
}

/** Lo que devuelve useBorrador, para pasárselo a otro componente. */
export type EstadoFormulario<T> = ReturnType<typeof useBorrador<T>>;

/** Valor de un formulario que se guarda en el navegador mientras se escribe y se recupera al volver. */
export function useBorrador<T>({ formulario, id, original, modelo = original }: Opciones<T>) {
  const clave = useClaveBorrador(formulario, id);
  const [recuperacion, setRecuperacion] = useState<Recuperacion<T>>(() =>
    decidirRecuperacion(leerBorrador<T>(obtenerAlmacen(), clave, modelo), original),
  );
  // null = sin tocar: se muestra siempre el original, aunque cambie por otra parte de la pantalla
  const [editado, setEditado] = useState<T | null>(() =>
    recuperacion.tipo === 'recuperar' ? recuperacion.valor : null,
  );
  const ultimoEditado = useRef(editado);
  const valor = editado ?? original;
  const hayCambios = editado !== null && serializar(editado) !== serializar(original);
  useAvisoCambios(hayCambios, { tieneBorrador: true });

  /** Muestra un valor y actualiza el borrador: lo guarda si difiere de la base o lo borra si es igual. */
  function aplicar(nuevo: T | null, base: string) {
    const cambiado = nuevo !== null && serializar(nuevo) !== base ? nuevo : null;
    ultimoEditado.current = cambiado;
    setEditado(cambiado);
    if (cambiado === null) borrarBorrador(obtenerAlmacen(), clave);
    else guardarBorrador(obtenerAlmacen(), clave, base, cambiado);
  }

  return {
    valor,
    recuperado: recuperacion.tipo === 'recuperar',
    hayPregunta: recuperacion.tipo === 'preguntar',
    hayCambios,
    cambiar: (nuevo: T) => aplicar(nuevo, serializar(original)),
    /** Recupera entero el borrador por el que se preguntó. */
    recuperar: () => {
      if (recuperacion.tipo !== 'preguntar') return;
      aplicar(recuperacion.valor, serializar(original));
      setRecuperacion({ tipo: 'ninguna' });
    },
    /** Descarta el borrador y vuelve al original. */
    descartar: () => {
      aplicar(null, serializar(original));
      setRecuperacion({ tipo: 'ninguna' });
    },
    /** Después de guardar, toma lo guardado como original; si se siguió escribiendo mientras tanto, lo conserva. */
    confirmarGuardado: (guardado: T) => {
      const siguioEscribiendo = ultimoEditado.current !== editado;
      aplicar(siguioEscribiendo ? ultimoEditado.current : null, serializar(guardado));
      setRecuperacion({ tipo: 'ninguna' });
    },
  };
}
