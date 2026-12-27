import { ESTILOS_ADMIN } from './comunes';

/** Pregunta antes de descartar algo escrito y sin guardar. */
export const MENSAJE_DESCARTAR = '¿Descartar lo que habías escrito? No se puede deshacer.';

const ESTILO_AVISO = 'flex flex-wrap items-center gap-3 rounded-xl bg-acento-suave px-4 py-3 text-sm text-acento-tinta';

type EstadoBorrador = {
  recuperado: boolean;
  hayPregunta: boolean;
  recuperar: () => void;
  descartar: () => void;
};

/** Avisa que se recuperó lo escrito, o pregunta qué hacer si el dato cambió desde entonces. */
export function AvisoBorrador({ borrador }: { borrador: EstadoBorrador }) {
  /** Pide confirmación y descarta lo que se había recuperado. */
  function descartarRecuperado() {
    if (window.confirm(MENSAJE_DESCARTAR)) borrador.descartar();
  }

  if (borrador.hayPregunta) {
    return (
      <div role="status" className={`mb-4 ${ESTILO_AVISO}`}>
        <p className="w-full">Hay un borrador anterior de este formulario. ¿Lo recuperás o lo descartás?</p>
        <button type="button" onClick={borrador.recuperar} className={ESTILOS_ADMIN.botonPrimario}>
          Recuperar
        </button>
        <button type="button" onClick={borrador.descartar} className={ESTILOS_ADMIN.botonSecundario}>
          Descartar
        </button>
      </div>
    );
  }

  if (!borrador.recuperado) return null;
  return (
    <div role="status" className={`mb-4 ${ESTILO_AVISO}`}>
      <p>Recuperamos lo que habías escrito. Todavía no está guardado.</p>
      <button type="button" onClick={descartarRecuperado} className={ESTILOS_ADMIN.botonSecundario}>
        Descartar
      </button>
    </div>
  );
}
