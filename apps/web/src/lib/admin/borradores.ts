/** Lo mínimo que se usa de localStorage (en los tests se reemplaza por un almacén en memoria). */
export type Almacen = Pick<Storage, 'getItem' | 'setItem' | 'removeItem' | 'key' | 'length'>;

export type BorradorGuardado<T> = { base: string; valor: T; guardadoEn: number };

/** Qué hacer con un borrador al abrir el formulario. */
export type Recuperacion<T> =
  | { tipo: 'ninguna' }
  | { tipo: 'recuperar'; valor: T }
  | { tipo: 'preguntar'; valor: T };

const PREFIJO = 'alpi-borrador:v1:';
export const DURACION_BORRADOR_MS = 7 * 24 * 60 * 60 * 1000;

/** Arma la clave de un borrador: cada administrador, formulario y registro tiene la suya. */
export function armarClaveBorrador(administradorId: string, formulario: string, id = ''): string {
  return `${PREFIJO}${administradorId}:${formulario}:${id}`;
}

/** Convierte un valor en texto con las claves ordenadas, para comparar sin depender del orden. */
export function serializar(valor: unknown): string {
  return JSON.stringify(valor, (_clave, actual: unknown) =>
    typeof actual === 'object' && actual !== null && !Array.isArray(actual)
      ? Object.fromEntries(Object.entries(actual).sort(([a], [b]) => (a < b ? -1 : 1)))
      : actual,
  );
}

/** Comprueba que un valor leído tenga los mismos campos y tipos que el modelo (descarta datos rotos o viejos). */
export function tieneMismaForma(modelo: unknown, valor: unknown): boolean {
  if (Array.isArray(modelo)) {
    return Array.isArray(valor) && (modelo.length === 0 || valor.every((item) => tieneMismaForma(modelo[0], item)));
  }
  if (typeof modelo === 'object' && modelo !== null) {
    if (typeof valor !== 'object' || valor === null || Array.isArray(valor)) return false;
    const campos = valor as Record<string, unknown>;
    return Object.entries(modelo).every(([campo, esperado]) => tieneMismaForma(esperado, campos[campo]));
  }
  return typeof modelo === typeof valor;
}

/** Interpreta el texto guardado; devuelve null si está roto o venció. */
function interpretar<T>(texto: string | null, ahora: number): BorradorGuardado<T> | null {
  if (!texto) return null;
  try {
    const guardado = JSON.parse(texto) as BorradorGuardado<T>;
    if (typeof guardado.base !== 'string' || typeof guardado.guardadoEn !== 'number') return null;
    return ahora - guardado.guardadoEn > DURACION_BORRADOR_MS ? null : guardado;
  } catch {
    return null;
  }
}

/** Lee un borrador; si no hay uno que sirva o el navegador bloquea el almacenamiento, devuelve null. */
export function leerBorrador<T>(
  almacen: Almacen | null,
  clave: string,
  modelo: unknown,
  ahora = Date.now(),
): BorradorGuardado<T> | null {
  try {
    const guardado = interpretar<T>(almacen?.getItem(clave) ?? null, ahora);
    return guardado && tieneMismaForma(modelo, guardado.valor) ? guardado : null;
  } catch {
    return null;
  }
}

/** Guarda un borrador junto con el dato original (la base); sin espacio o sin permiso, sigue sin guardar. */
export function guardarBorrador(
  almacen: Almacen | null,
  clave: string,
  base: string,
  valor: unknown,
  ahora = Date.now(),
): void {
  try {
    almacen?.setItem(clave, JSON.stringify({ base, valor, guardadoEn: ahora }));
  } catch {
    // Sin almacenamiento, el formulario funciona igual: solo no se puede recuperar
  }
}

/** Borra un borrador. */
export function borrarBorrador(almacen: Almacen | null, clave: string): void {
  try {
    almacen?.removeItem(clave);
  } catch {
    // Sin almacenamiento no hay nada que borrar
  }
}

/** Devuelve las claves guardadas que empiezan con un prefijo. */
function listarClaves(almacen: Almacen, prefijo: string): string[] {
  return Array.from({ length: almacen.length }, (_, indice) => almacen.key(indice)).filter(
    (clave): clave is string => clave?.startsWith(prefijo) ?? false,
  );
}

/** Indica si un administrador tiene algún borrador guardado, aunque su formulario no esté a la vista. */
export function hayBorradoresDe(almacen: Almacen | null, administradorId: string): boolean {
  try {
    return almacen !== null && listarClaves(almacen, `${PREFIJO}${administradorId}:`).length > 0;
  } catch {
    return false;
  }
}

/** Borra todos los borradores de un administrador (al salir del panel). */
export function borrarBorradoresDe(almacen: Almacen | null, administradorId: string): void {
  try {
    if (!almacen) return;
    listarClaves(almacen, `${PREFIJO}${administradorId}:`).forEach((clave) => almacen.removeItem(clave));
  } catch {
    // Sin almacenamiento no hay nada que borrar
  }
}

/** Borra los borradores vencidos o rotos de cualquier formulario, para que no se acumulen. */
export function borrarBorradoresVencidos(almacen: Almacen | null, ahora = Date.now()): void {
  try {
    if (!almacen) return;
    listarClaves(almacen, PREFIJO)
      .filter((clave) => interpretar(almacen.getItem(clave), ahora) === null)
      .forEach((clave) => almacen.removeItem(clave));
  } catch {
    // Sin almacenamiento no hay nada que borrar
  }
}

/**
 * Decide qué hacer con un borrador: si el dato original no cambió, se recupera solo; si cambió, se pregunta.
 * Si lo escrito coincide con lo que ya está guardado, no hay nada que recuperar.
 */
export function decidirRecuperacion<T>(guardado: BorradorGuardado<T> | null, original: T): Recuperacion<T> {
  if (!guardado) return { tipo: 'ninguna' };
  const base = serializar(original);
  if (serializar(guardado.valor) === base) return { tipo: 'ninguna' };
  return { tipo: guardado.base === base ? 'recuperar' : 'preguntar', valor: guardado.valor };
}

/** Indica si hay un borrador con cambios de verdad: que exista y no coincida con lo que ya está guardado. */
export function hayBorradorPendiente<T>(almacen: Almacen | null, clave: string, original: T, modelo: unknown): boolean {
  return decidirRecuperacion(leerBorrador<T>(almacen, clave, modelo), original).tipo !== 'ninguna';
}

/** Devuelve el almacenamiento del navegador, o null si está bloqueado o no existe. */
export function obtenerAlmacen(): Almacen | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}
