import { expect, test, type Page } from '@playwright/test';
import { TERMO } from '../../datos';
import { crearFotoLiviana, simularFotos } from '../../fotos';
import { exigirAltoParaTocar, exigirSinDeslizarDeCostado } from '../../pantalla';

/** Abre el producto y devuelve el campo para elegir fotos. */
async function abrirFotos(page: Page) {
  await page.goto('/admin/productos');
  await page.getByRole('link', { name: TERMO.nombre }).click();
  await expect(page.getByRole('heading', { name: /^Fotos/ })).toBeVisible();
  return page.locator('#fotos input[type="file"]');
}

test('si una foto falla suben las demás, dice cuál fue y se puede reintentar', async ({ page }) => {
  const recibidas = await simularFotos(page, { falla: (numero) => numero === 2 });
  const campo = await abrirFotos(page);
  await campo.setInputFiles(['uno.jpg', 'dos.jpg', 'tres.jpg'].map(crearFotoLiviana));

  await expect(page.getByText('Subimos 2 de 3 fotos.')).toBeVisible();
  await expect(page.locator('#fotos').getByRole('alert')).toContainText('"dos.jpg"');
  await expect(page.getByRole('heading', { name: 'Fotos (2/10)' })).toBeVisible();

  await page.getByRole('button', { name: 'Reintentar' }).click();
  await expect(page.getByText('Foto subida.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Fotos (3/10)' })).toBeVisible();
  await expect(page.locator('#fotos').getByRole('alert')).toHaveCount(0);
  expect(recibidas.map(({ nombre }) => nombre)).toEqual(['uno.jpg', 'dos.jpg', 'tres.jpg', 'dos.jpg']);
});

test('el aviso del máximo no tapa el error de una foto', async ({ page }) => {
  await simularFotos(page, { fotosPrevias: 7, falla: (numero) => numero === 1 });
  const campo = await abrirFotos(page);
  await campo.setInputFiles(['a.jpg', 'b.jpg', 'c.jpg', 'd.jpg', 'e.jpg'].map(crearFotoLiviana));

  await expect(page.getByText('Subimos 2 de 3 fotos.')).toBeVisible();
  await expect(page.getByText('Quedaron 2 fotos afuera: un producto puede tener hasta 10.')).toBeVisible();
  await expect(page.locator('#fotos').getByRole('alert')).toContainText('"a.jpg"');
});

test('un archivo que no es una foto no frena a los demás', async ({ page }) => {
  await simularFotos(page);
  const campo = await abrirFotos(page);
  await campo.setInputFiles([
    { name: 'precios.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF') },
    crearFotoLiviana('mate.jpg'),
  ]);
  await expect(page.getByText('Subimos 1 de 2 fotos.')).toBeVisible();
  await expect(page.locator('#fotos').getByRole('alert')).toContainText('"precios.pdf" no es una foto');
  await expect(page.getByRole('button', { name: 'Reintentar' })).toHaveCount(0);
});

test('los botones de cada foto se tocan cómodo', async ({ page }) => {
  await simularFotos(page, { fotosPrevias: 3 });
  await abrirFotos(page);
  const segunda = page.locator('#fotos').getByRole('listitem').nth(1);
  for (const nombre of ['Mover a la izquierda', 'Mover a la derecha', 'Hacer principal', 'Eliminar']) {
    await exigirAltoParaTocar(segunda.getByRole('button', { name: nombre }));
  }
  await exigirSinDeslizarDeCostado(page);
});
