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

test('la marca "Sin guardar" sigue a los precios por escala mientras se escriben', async ({ page }) => {
  await abrirProducto(page, MATE.nombre);
  const negro = page.getByRole('button', { name: /^Negro/ });
  await negro.click();
  await page.getByRole('button', { name: 'Precios por escala' }).click();
  await page.getByLabel('Precio fijo para Mayorista').fill('8500');
  await expect(negro).toContainText('Sin guardar');
  await page.getByLabel('Precio fijo para Mayorista').fill('');
  await expect(negro).not.toContainText('Sin guardar');
});

test('la única variante sigue abierta al agregar otra', async ({ page }) => {
  await abrirProducto(page, TERMO.nombre);
  await page.getByRole('button', { name: '+ Agregar variante' }).click();
  await page.getByLabel('SKU (código)').last().fill('TERMO-PLEGABLE');
  await page.getByLabel('Nombre (color o modelo)').last().fill('Rojo');
  await page.getByLabel('Precio ($)', { exact: true }).last().fill('31000');
  await page.getByLabel('Stock').last().fill('3');
  await page.getByRole('button', { name: 'Crear variante' }).click();

  await expect(page.getByRole('button', { name: /^Rojo/ })).toHaveAttribute('aria-expanded', 'false');
  await expect(page.getByRole('button', { name: /^Único/ })).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByLabel('Stock').first()).toBeVisible();

  // Se deja el producto como estaba para las demás pruebas
  page.on('dialog', (dialogo) => dialogo.accept());
  await page.getByRole('button', { name: /^Rojo/ }).click();
  await page.getByRole('button', { name: 'Eliminar' }).last().click();
  await expect(page.getByRole('heading', { name: 'Variantes (1)' })).toBeVisible();
});
