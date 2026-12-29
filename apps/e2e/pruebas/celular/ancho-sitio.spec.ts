import { expect, test, type Page } from '@playwright/test';
import { MATE, TERMO } from '../../datos';
import { exigirSinDeslizarDeCostado } from '../../pantalla';

/** Margen que deja el sitio a cada lado en el celular. */
const MARGEN = 16;
const ANCHOS = [360, 320];

/** Comprueba que el contenido respete el margen derecho, además de no deslizarse de costado. */
async function exigirMargen(page: Page, selector: string): Promise<void> {
  const caja = await page.locator(selector).first().boundingBox();
  const ancho = page.viewportSize()?.width ?? 0;
  expect(Math.floor((caja?.x ?? 0) + (caja?.width ?? Infinity))).toBeLessThanOrEqual(ancho - MARGEN);
  await exigirSinDeslizarDeCostado(page);
}

for (const width of ANCHOS) {
  test(`las páginas del sitio entran en una pantalla de ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 760 });
    for (const ruta of ['/', '/productos', '/pedido', '/condiciones', '/preguntas-frecuentes', '/no-existe']) {
      await page.goto(ruta);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await exigirSinDeslizarDeCostado(page);
    }
  });

  test(`la ficha y un pedido de millones entran en una pantalla de ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 760 });
    await page.goto('/productos');
    await page.getByRole('link', { name: new RegExp(MATE.nombre) }).click();
    await expect(page.getByRole('table')).toBeVisible();
    await exigirMargen(page, 'main table');

    await page.goto('/productos');
    await page.getByRole('link', { name: new RegExp(TERMO.nombre) }).click();
    const cantidad = page.getByLabel('Cantidad a agregar');
    await cantidad.fill('9999');
    await cantidad.press('Enter');
    await page.getByRole('button', { name: 'Agregar al pedido' }).click();
    await page.getByRole('link', { name: 'Ver pedido' }).click();
    await expect(page.getByRole('button', { name: 'Quitar', exact: true })).toBeVisible();
    await exigirMargen(page, 'main ul > li');
    await exigirMargen(page, 'main aside');
  });
}
