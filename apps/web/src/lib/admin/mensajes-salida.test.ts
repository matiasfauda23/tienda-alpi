import { describe, expect, it } from 'vitest';
import { armarMensajeDeSalida } from './mensajes-salida';

describe('armarMensajeDeSalida', () => {
  it('sin cambios no pregunta nada', () => {
    expect(armarMensajeDeSalida([], false)).toBeNull();
    expect(armarMensajeDeSalida([], true)).toBeNull();
  });

  it('si todos los formularios guardan borrador, aclara que se van a recuperar', () => {
    expect(armarMensajeDeSalida([true, true], false)).toContain('los vas a encontrar cuando vuelvas');
  });

  it('si alguno no guarda borrador, avisa que se pierde', () => {
    expect(armarMensajeDeSalida([true, false], false)).toContain('se van a perder');
  });

  it('al cerrar la sesión se pierden también los borradores', () => {
    expect(armarMensajeDeSalida([true], true)).toContain('se van a perder');
  });
});
