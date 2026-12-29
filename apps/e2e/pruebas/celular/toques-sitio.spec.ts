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
