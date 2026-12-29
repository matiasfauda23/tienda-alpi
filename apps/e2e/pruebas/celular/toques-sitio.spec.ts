import { expect, test } from '@playwright/test';
import { TERMO } from '../../datos';
import { exigirAltoParaTocar, exigirSinDeslizarDeCostado } from '../../pantalla';

test('los links del pie se tocan cómodo', async ({ page }) => {
  await page.goto('/condiciones');
  // El logo del pie no es un link: todos los que hay son de contacto o de información
  const enlaces = page.locator('footer').getByRole('link');
  await expect(enlaces.filter({ hasText: 'Botón de arrepentimiento' })).toBeVisible();
  for (const enlace of await enlaces.all()) await exigirAltoParaTocar(enlace);
  await exigirSinDeslizarDeCostado(page);
});

test('"Quitar" y "Vaciar pedido" se tocan cómodo y siguen funcionando', async ({ page }) => {
  await page.goto('/productos');
  await page.getByRole('link', { name: new RegExp(TERMO.nombre) }).click();
  await page.getByRole('button', { name: 'Agregar al pedido' }).click();
  await page.getByRole('link', { name: 'Ver pedido' }).click();

  const quitar = page.getByRole('button', { name: 'Quitar', exact: true });
  await expect(quitar).toBeVisible();
  await exigirAltoParaTocar(quitar);
  await exigirAltoParaTocar(page.getByRole('button', { name: 'Vaciar pedido' }));
  await exigirSinDeslizarDeCostado(page);

  await quitar.click();
  await expect(page.getByText('Tu pedido está vacío')).toBeVisible();
});

test('los links de la ruta de la ficha se tocan cómodo', async ({ page }) => {
  await page.goto('/productos');
  await page.getByRole('link', { name: new RegExp(TERMO.nombre) }).click();
  const ruta = page.getByRole('navigation', { name: 'Migas de pan' }).getByRole('link');
  await expect(ruta).toHaveText(['Inicio', 'Productos', TERMO.categoria]);
  for (const enlace of await ruta.all()) await exigirAltoParaTocar(enlace);
  await exigirSinDeslizarDeCostado(page);
});

test('"Quitarlos" y "Seguir sumando productos" se tocan cómodo y siguen funcionando', async ({ page }) => {
  await page.goto('/productos');
  await page.getByRole('link', { name: new RegExp(TERMO.nombre) }).click();
  await page.getByRole('button', { name: 'Agregar al pedido' }).click();
  await expect(page.getByText('Agregaste 1 unidad.')).toBeVisible();
  // Suma al pedido guardado una variante que ya no existe, como si se hubiera borrado de la tienda
  await page.evaluate(() => {
    const lineas = JSON.parse(localStorage.getItem('alpi-pedido') ?? '[]');
    const borrada = { ...lineas[0], varianteId: '99999999-9999-4999-8999-999999999999' };
    localStorage.setItem('alpi-pedido', JSON.stringify([...lineas, borrada]));
  });
  await page.goto('/pedido');

  const quitarlos = page.getByRole('button', { name: 'Quitarlos' });
  const seguir = page.getByRole('link', { name: 'Seguir sumando productos' });
  await expect(quitarlos).toBeVisible();
  await exigirAltoParaTocar(quitarlos);
  await exigirAltoParaTocar(seguir);
  await exigirSinDeslizarDeCostado(page);

  await quitarlos.click();
  await expect(quitarlos).toBeHidden();
  await expect(page.getByRole('button', { name: 'Quitar', exact: true })).toHaveCount(1);
  await seguir.click();
  await expect(page).toHaveURL(/\/productos$/);
});
