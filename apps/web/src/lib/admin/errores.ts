import { ErrorDeApiAdmin, ErrorDeConexion } from './cliente-admin';

/** Traduce cualquier error del panel a un mensaje claro para mostrar. */
export function describirError(error: unknown): string {
  if (error instanceof ErrorDeApiAdmin) {
    if (error.estado === 413) return 'El archivo es demasiado grande para subirlo.';
    if (error.estado === 429) return 'Demasiados pedidos seguidos. Esperá un minuto y probá de nuevo.';
    if (error.estado === 503) return error.message;
    if (error.estado >= 500) return 'Ocurrió un error en el servidor. Probá de nuevo en un momento.';
    return error.message;
  }
  return 'No se pudo conectar con el servidor. Probá de nuevo.';
}

/** Describe el error de un guardado: sin conexión, aclara que lo escrito no se perdió. */
export function describirErrorDeAccion(error: unknown): string {
  if (error instanceof ErrorDeConexion) {
    return 'No pudimos conectarnos. Lo que escribiste sigue acá. Probá de nuevo cuando tengas señal.';
  }
  return describirError(error);
}
