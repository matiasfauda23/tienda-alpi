import type { ReactNode } from 'react';

type PropsTabla = { nombre: string; columnas: readonly string[]; children: ReactNode };
type PropsCelda = {
  /** Nombre del dato: se ve solo en las tarjetas, porque en la tabla ya está en el encabezado. */
  etiqueta?: string;
  /** Marca la celda que identifica la fila (el título de la tarjeta). */
  esTitulo?: boolean;
  /** En la tarjeta ocupa media fila, con la etiqueta arriba. */
  media?: boolean;
  children: ReactNode;
};

/**
 * Tabla que en el celular se ve como tarjetas, sin nada escondido al costado.
 * Es el mismo HTML con otra forma; los roles están escritos porque el navegador deja de tratarla
 * como tabla cuando cambia el "display", y los lectores de pantalla perderían las filas y columnas.
 */
export function TablaAdaptable({ nombre, columnas, children }: PropsTabla) {
  return (
    <div className="relative md:overflow-x-auto md:rounded-2xl md:border md:border-borde md:bg-superficie">
      <table role="table" aria-label={nombre} className="block w-full text-sm md:table">
        <thead
          role="rowgroup"
          className="sr-only text-left text-texto-suave md:not-sr-only md:table-header-group md:border-b md:border-borde"
        >
          <tr role="row">
            {columnas.map((columna) => (
              <th key={columna} role="columnheader" scope="col" className="font-medium md:px-4 md:py-3">
                {columna}
              </th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup" className="flex flex-col gap-3 md:table-row-group">
          {children}
        </tbody>
      </table>
    </div>
  );
}

/** Una fila de la tabla, o una tarjeta en el celular. */
export function FilaAdaptable({ children }: { children: ReactNode }) {
  return (
    <tr
      role="row"
      className="grid grid-cols-2 gap-x-4 gap-y-2 rounded-2xl border border-borde bg-superficie p-4 md:table-row md:rounded-none md:border-x-0 md:border-t-0 md:last:border-b-0"
    >
      {children}
    </tr>
  );
}

/** Un dato de la fila, con su nombre al lado (o arriba) cuando se ve como tarjeta. */
export function CeldaAdaptable({ etiqueta, esTitulo = false, media = false, children }: PropsCelda) {
  const Celda = esTitulo ? 'th' : 'td';
  const forma = media ? 'flex-col gap-1' : 'col-span-2 items-center justify-between gap-4';
  return (
    <Celda
      role={esTitulo ? 'rowheader' : 'cell'}
      scope={esTitulo ? 'row' : undefined}
      className={`flex min-w-0 text-left font-normal md:table-cell md:px-4 md:py-3 ${forma}`}
    >
      {etiqueta && (
        <span aria-hidden="true" className="shrink-0 text-texto-suave md:hidden">
          {etiqueta}
        </span>
      )}
      <div className={media ? 'w-full' : 'min-w-0'}>{children}</div>
    </Celda>
  );
}
