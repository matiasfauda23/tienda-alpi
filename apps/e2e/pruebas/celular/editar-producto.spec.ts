import { expect, test, type Page } from '@playwright/test';
import { MATE, TERMO } from '../../datos';

/** Abre el editor de un producto desde el listado. */
async function abrirProducto(page: Page, nombre: string): Promise<void> {
  await page.goto('/admin/productos');
  await page.getByRole('link', { name: nombre }).click();
  await expect(page.getByRole('heading', { level: 1, name: nombre })).toBeVisible();
}

test('el índice lleva a cada parte sin taparle el título y queda a la vista', async ({ page }) => {
  await abrirProducto(page, MATE.nombre);
  const indice = page.getByRole('navigation', { name: 'Partes del producto' });
  await indice.getByRole('link', { name: 'Fotos' }).click();
  const titulo = page.getByRole('heading', { name: /^Fotos/ });
  await expect(titulo).toBeInViewport({ ratio: 1 });
  await expect(indice).toBeInViewport({ ratio: 1 });
  const cajaIndice = await indice.boundingBox();
  const cajaTitulo = await titulo.boundingBox();
  expect(cajaTitulo?.y ?? 0).toBeGreaterThanOrEqual((cajaIndice?.y ?? 0) + (cajaIndice?.height ?? 0));
});

test('plegar una variante no pierde lo escrito ni el aviso de salida, y marca que falta guardar', async ({ page }) => {
  await abrirProducto(page, MATE.nombre);
  const negro = page.getByRole('button', { name: /^Negro/ });
  const stock = page.getByLabel('Stock');
  await expect(negro).toContainText('Stock 50');
  await expect(stock).toHaveCount(2);
  await expect(stock.first()).toBeHidden();

  await negro.click();
  await stock.first().fill('41');
  await negro.click();
  await expect(stock.first()).toBeHidden();
  await expect(negro).toContainText('Sin guardar');

  const pregunta = page.waitForEvent('dialog');
  const salir = page.getByRole('navigation', { name: 'Panel' }).getByRole('link', { name: 'Escalas' }).click();
  const dialogo = await pregunta;
  expect(dialogo.message()).toContain('Tenés cambios sin guardar');
  await dialogo.dismiss();
  await salir;

  await negro.click();
  await expect(stock.first()).toHaveValue('41');
});

test('una variante con precios sin guardar arranca abierta al volver', async ({ page }) => {
  await abrirProducto(page, MATE.nombre);
  const negro = page.getByRole('button', { name: /^Negro/ });
  await negro.click();
  await page.getByRole('button', { name: 'Precios por escala' }).click();
  await page.getByLabel('Precio fijo para Mayorista').fill('8500');
  await negro.click();
  await expect(negro).toContainText('Sin guardar');

  page.on('dialog', (dialogo) => dialogo.accept());
  await page.reload();
  await expect(page.getByLabel('Precio fijo para Mayorista')).toHaveValue('8500');
  await expect(page.getByRole('button', { name: /^Verde/ })).toHaveAttribute('aria-expanded', 'false');
});

test('si el producto tiene una sola variante, se ve abierta', async ({ page }) => {
  await abrirProducto(page, TERMO.nombre);
  await expect(page.getByLabel('Stock')).toBeVisible();
});
