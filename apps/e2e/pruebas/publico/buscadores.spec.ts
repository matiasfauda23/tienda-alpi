import { expect, test } from '@playwright/test';
import { MATE } from '../../datos';

test('robots.txt deja indexar la tienda y no el panel', async ({ request }) => {
  const texto = await (await request.get('/robots.txt')).text();
  expect(texto).toContain('Disallow: /admin');
  expect(texto).toContain('Disallow: /pedido');
  expect(texto).toContain('/sitemap.xml');
});

test('el sitemap incluye las páginas fijas y los productos', async ({ request }) => {
  const texto = await (await request.get('/sitemap.xml')).text();
  expect(texto).toContain('/preguntas-frecuentes</loc>');
  expect(texto).toContain('/productos/mate-termico-imperial</loc>');
  expect(MATE.nombre).toBe('Mate Térmico Imperial');
});

test('una dirección que no existe muestra el 404 con navegación', async ({ page }) => {
  const respuesta = await page.goto('/esta-pagina-no-existe');
  expect(respuesta?.status()).toBe(404);
  await expect(page.getByRole('heading', { name: 'No encontramos esta página' })).toBeVisible();
  await page.getByRole('link', { name: 'Ver productos' }).click();
  await expect(page).toHaveURL(/\/productos$/);
});
