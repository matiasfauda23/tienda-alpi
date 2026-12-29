/**
 * Genera un UUID versión 4. No usa crypto.randomUUID() porque solo existe en páginas seguras (HTTPS o localhost),
 * y al probar el panel desde el celular por la red local la página se abre por HTTP.
 */
export function crearIdUnico(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40; // Versión 4
  bytes[8] = (bytes[8] & 0x3f) | 0x80; // Variante estándar
  const texto = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  return texto.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5');
}
