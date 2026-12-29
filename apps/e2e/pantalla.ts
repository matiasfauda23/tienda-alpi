import { expect, type Locator, type Page } from '@playwright/test';

/** Alto mínimo para tocar un botón con el dedo sin errarle. */
const ALTO_MINIMO_TOQUE = 44;

/** Comprueba que un elemento se vea entero a lo ancho de la pantalla, sin tener que deslizar. */
export async function exigirQueEntreALoAncho(page: Page, elemento: Locator): Promise<void> {
  await expect(elemento).toBeVisible();
  const caja = await elemento.boundingBox();
  const ancho = page.viewportSize()?.width ?? 0;
  expect(caja?.x ?? -1).toBeGreaterThanOrEqual(0);
  expect((caja?.x ?? 0) + (caja?.width ?? Infinity)).toBeLessThanOrEqual(ancho);
}

/** Comprueba que la página no se deslice de costado. */
export async function exigirSinDeslizarDeCostado(page: Page): Promise<void> {
  const sobrante = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(sobrante).toBeLessThanOrEqual(0);
}

/** Comprueba que un elemento tenga alto suficiente para tocarlo con el dedo. */
export async function exigirAltoParaTocar(elemento: Locator): Promise<void> {
  const caja = await elemento.boundingBox();
  expect(Math.round(caja?.height ?? 0)).toBeGreaterThanOrEqual(ALTO_MINIMO_TOQUE);
}
