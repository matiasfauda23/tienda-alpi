import { expect, test } from '@playwright/test';

/** Anchos donde cambia el encabezado: el menú desplegable se usa hasta que entran todos los links. */
const ANCHO_CON_LINKS = 900;

test('en la compu los links están a la vista y no hay botón de menú', async ({ page }) => {
  await page.setViewportSize({ width: ANCHO_CON_LINKS, height: 800 });
  await page.goto('/');
  const menu = page.getByRole('navigation', { name: 'Principal' });
  await expect(menu.getByRole('link')).toHaveText([
    'Productos',
    'Precios por cantidad',
    'Condiciones de venta',
    'Preguntas frecuentes',
  ]);
  // Ningún link queda cortado ni hay que deslizar para verlo
  expect(await menu.evaluate((nav) => nav.scrollWidth - nav.clientWidth)).toBeLessThanOrEqual(0);
  await expect(page.getByRole('button', { name: 'Abrir menú' })).toBeHidden();
});

test('si la ventana se agranda con el menú abierto, la página se puede volver a deslizar', async ({ page }) => {
  await page.setViewportSize({ width: ANCHO_CON_LINKS - 1, height: 600 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Abrir menú' }).click();
  await page.setViewportSize({ width: ANCHO_CON_LINKS, height: 600 });
  await expect(page.getByRole('button', { name: 'Cerrar menú' })).toBeHidden();
  await page.mouse.move(400, 400);
  await page.mouse.wheel(0, 400);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
});
