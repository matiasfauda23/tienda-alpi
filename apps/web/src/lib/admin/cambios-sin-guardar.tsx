'use client';

import { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, type ReactNode } from 'react';
import { hayBorradoresDe, obtenerAlmacen } from './borradores';
import { armarMensajeDeSalida } from './mensajes-salida';
import { useSesion } from './sesion';

type ValorCambios = {
  registrar: (id: string, tieneBorrador: boolean) => () => void;
  confirmarSalida: () => boolean;
  confirmarCierreDeSesion: () => boolean;
};

const ContextoCambios = createContext<ValorCambios | null>(null);

/** Lleva la cuenta de los formularios del panel con cambios sin guardar. */
export function ProveedorCambios({ children }: { children: ReactNode }) {
  const { sesion } = useSesion();
  const administradorId = sesion.estado === 'activa' ? sesion.administrador.id : '';
  const pendientes = useRef(new Map<string, boolean>());

  /** Anota un formulario con cambios y devuelve la función para quitarlo. */
  const registrar = useCallback((id: string, tieneBorrador: boolean) => {
    pendientes.current.set(id, tieneBorrador);
    return () => {
      pendientes.current.delete(id);
    };
  }, []);

  const valor = useMemo<ValorCambios>(() => {
    /** Si hay cambios pendientes pregunta antes de seguir; sin cambios, deja pasar. */
    const confirmar = (cierraSesion: boolean) => {
      // Al cerrar la sesión se borran todos los borradores, también los de formularios que no están a la vista
      const ocultos = cierraSesion && hayBorradoresDe(obtenerAlmacen(), administradorId) ? [true] : [];
      const mensaje = armarMensajeDeSalida([...pendientes.current.values(), ...ocultos], cierraSesion);
      return mensaje === null || window.confirm(mensaje);
    };
    return {
      registrar,
      confirmarSalida: () => confirmar(false),
      confirmarCierreDeSesion: () => confirmar(true),
    };
  }, [administradorId, registrar]);

  return <ContextoCambios.Provider value={valor}>{children}</ContextoCambios.Provider>;
}

/** Hook para preguntar antes de salir de una pantalla del panel. */
export function useCambiosSinGuardar(): ValorCambios {
  const valor = useContext(ContextoCambios);
  if (!valor) throw new Error('useCambiosSinGuardar debe usarse dentro de <ProveedorCambios>.');
  return valor;
}

/** Mientras el formulario tenga cambios sin guardar, avisa antes de salir, recargar o cerrar la pestaña. */
export function useAvisoCambios(hayCambios: boolean, { tieneBorrador }: { tieneBorrador: boolean }): void {
  const { registrar } = useCambiosSinGuardar();
  const id = useId();

  useEffect(() => {
    if (!hayCambios) return;
    const quitar = registrar(id, tieneBorrador);

    /**
     * Pide al navegador que avise antes de recargar o cerrar (el texto lo pone el navegador).
     * Se crea una por formulario: si la compartieran, al quitarla uno se apagaría el aviso de todos.
     */
    const avisarAntesDeSalir = (evento: BeforeUnloadEvent) => evento.preventDefault();
    window.addEventListener('beforeunload', avisarAntesDeSalir);
    return () => {
      quitar();
      window.removeEventListener('beforeunload', avisarAntesDeSalir);
    };
  }, [hayCambios, id, registrar, tieneBorrador]);
}
