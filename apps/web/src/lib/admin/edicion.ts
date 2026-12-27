'use client';

import { useState } from 'react';
import { useBorrador } from './use-borrador';

type Opciones = { formulario: string; modelo?: unknown };

/** Estado de edición de una sección: borrador recuperable, cambios, errores visibles y aviso de guardado. */
export function useEdicion<T>(original: T, { formulario, modelo }: Opciones) {
  const borrador = useBorrador<T>({ formulario, original, modelo });
  const [mostrarErrores, setMostrarErrores] = useState(false);
  const [guardado, setGuardado] = useState(false);

  return {
    ...borrador,
    borrador: borrador.valor,
    mostrarErrores,
    guardado,
    cambiar: (nuevo: T) => {
      borrador.cambiar(nuevo);
      setGuardado(false);
    },
    intentarGuardar: () => setMostrarErrores(true),
    confirmarGuardado: (valorGuardado: T) => {
      borrador.confirmarGuardado(valorGuardado);
      setMostrarErrores(false);
      setGuardado(true);
    },
  };
}
