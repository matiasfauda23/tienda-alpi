import { describe, expect, it, vi } from 'vitest';
import { crearIdUnico } from './id-unico';

describe('crearIdUnico', () => {
  it('genera UUID versión 4 distintos', () => {
    const ids = Array.from({ length: 100 }, crearIdUnico);
    ids.forEach((id) => expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/));
    expect(new Set(ids).size).toBe(100);
  });

  it('funciona en una página HTTP, donde no existe crypto.randomUUID', () => {
    const { getRandomValues } = crypto;
    vi.stubGlobal('crypto', { getRandomValues: getRandomValues.bind(crypto) });
    expect(crearIdUnico()).toHaveLength(36);
    vi.unstubAllGlobals();
  });
});
