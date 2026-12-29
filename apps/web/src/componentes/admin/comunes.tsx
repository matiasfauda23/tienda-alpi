/** Medidas para tocar cómodo con el dedo: 44 px de alto como mínimo. */
const BASE_BOTON =
  'inline-flex min-h-11 items-center justify-center rounded-full px-5 py-2 text-center text-sm font-semibold transition disabled:opacity-50';

/** Estilos del panel. Los campos usan 16 px (text-base) porque con menos el iPhone hace zoom al tocarlos. */
export const ESTILOS_ADMIN = {
  campo:
    'min-h-11 w-full rounded-lg border border-borde bg-fondo px-3 py-2 text-base text-texto focus:border-acento focus:outline-none',
  botonPrimario: `${BASE_BOTON} bg-acento text-white hover:bg-acento-oscuro`,
  botonSecundario: `${BASE_BOTON} border border-borde bg-superficie text-texto hover:border-acento`,
  botonPeligro: `${BASE_BOTON} border border-oferta/40 bg-superficie text-oferta hover:border-oferta`,
  botonTexto:
    'inline-flex min-h-11 items-center text-sm font-semibold text-acento-oscuro hover:underline disabled:opacity-50',
  botonFlecha:
    'inline-flex size-11 items-center justify-center rounded-lg border border-borde bg-superficie text-lg hover:border-acento disabled:opacity-30',
  casilla: 'size-5 shrink-0 accent-acento',
} as const;

/** Indicador de carga de una sección del panel. */
export function CargandoAdmin() {
  return <div className="h-48 animate-pulse rounded-2xl bg-borde/60" aria-busy="true" />;
}

/** Error al cargar una sección, con botón para reintentar. */
export function ErrorDeCarga({ mensaje, alReintentar }: { mensaje: string; alReintentar: () => void }) {
  return (
    <div className="rounded-2xl border border-oferta/40 p-6 text-center">
      <p className="text-oferta">{mensaje}</p>
      <button type="button" onClick={alReintentar} className={`mt-4 ${ESTILOS_ADMIN.botonSecundario}`}>
        Reintentar
      </button>
    </div>
  );
}

/** Mensaje de error de una acción (guardar, borrar), anunciado a lectores de pantalla. */
export function AvisoError({ mensaje }: { mensaje: string | null }) {
  if (!mensaje) return null;
  return (
    <p role="alert" className="text-sm text-oferta">
      {mensaje}
    </p>
  );
}
