/**
 * Arma la pregunta para salir con cambios sin guardar; devuelve null si no hay ninguno.
 * Recibe, por cada formulario con cambios, si guarda borrador. Al cerrar la sesión los borradores se borran.
 */
export function armarMensajeDeSalida(conBorrador: readonly boolean[], cierraSesion: boolean): string | null {
  if (conBorrador.length === 0) return null;
  const seConservan = !cierraSesion && conBorrador.every(Boolean);
  return seConservan
    ? 'Tenés cambios sin guardar. Si salís, no se publican, pero los vas a encontrar cuando vuelvas a este formulario. ¿Salir igual?'
    : 'Tenés cambios sin guardar y se van a perder. ¿Salir igual?';
}
