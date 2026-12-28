import { expect, test } from '@playwright/test';
import { TERMO } from '../../datos';
import { frenarPedido } from '../../red';

test('mientras se crea un producto el formulario queda bloqueado', async ({ page }) => {
  await page.goto('/admin/productos/nuevo');
  const nombre = page.getByLabel('Nombre', { exact: true });
  await nombre.fill('Mate de alta lenta');
  await page.getByLabel('Categoría').selectOption({ label: 'Mates' });
  await page.getByLabel('SKU (código)').fill('MATE-LENTO');
  await page.getByLabel('Nombre (color o modelo)').fill('Único');
  await page.getByLabel('Precio ($)', { exact: true }).fill('12000');
  await page.getByLabel('Stock').fill('5');
  await page.getByLabel('Visible en la tienda').uncheck();

  const soltar = await frenarPedido(page, '**/api/admin/productos', 'POST');
  await page.getByRole('button', { name: 'Crear producto' }).click();
  await expect(nombre).toBeDisabled();
  await expect(page.getByLabel('Stock')).toBeDisabled();
  await expect(page.getByRole('button', { name: '+ Agregar otra variante' })).toBeDisabled();

  // Cancelar a mitad de camino no frena el alta: el link queda sin efecto hasta que termine
  await page.getByRole('link', { name: 'Cancelar' }).click({ force: true });
  await expect(page).toHaveURL(/\/admin\/productos\/nuevo/);

  soltar();
  await expect(page.getByRole('heading', { level: 1, name: 'Mate de alta lenta' })).toBeVisible();
  await page.goto('/admin/productos/nuevo');
  await expect(nombre).toBeEnabled();
  await expect(nombre).toHaveValue('');
});

test('mientras se crea una variante el formulario queda bloqueado, y si falla se puede corregir', async ({ page }) => {
  await page.goto('/admin/productos');
  await page.getByRole('link', { name: TERMO.nombre }).click();
  await page.getByRole('button', { name: '+ Agregar variante' }).click();
  const sku = page.getByLabel('SKU (código)').last();
  // SKU repetido: la API lo rechaza y no queda una variante de más para los otros tests
  await sku.fill('TERMO-ACERO');
  await page.getByLabel('Nombre (color o modelo)').last().fill('Repetida');
  await page.getByLabel('Precio ($)', { exact: true }).last().fill('30000');
  await page.getByLabel('Stock').last().fill('1');

  const soltar = await frenarPedido(page, '**/api/admin/productos/*/variantes', 'POST');
  await page.getByRole('button', { name: 'Crear variante' }).click();
  await expect(sku).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Cancelar' })).toBeDisabled();

  soltar();
  await expect(sku).toBeEnabled();
  await expect(sku).toHaveValue('TERMO-ACERO');
  await expect(page.getByText(/SKU/).last()).toBeVisible();

  page.once('dialog', (dialogo) => dialogo.accept());
  await page.getByRole('button', { name: 'Cancelar' }).click();
  await expect(page.getByRole('button', { name: '+ Agregar variante' })).toBeVisible();
});
