import { expect, test } from '@playwright/test';
import { TERMO } from '../../datos';

test('en la compu solo se ofrece elegir fotos, no la cámara', async ({ page }) => {
  await page.goto('/admin/productos');
  await page.getByRole('link', { name: TERMO.nombre }).click();
  const fotos = page.locator('#fotos');
  await expect(fotos.getByText('Elegir de la galería')).toBeVisible();
  await expect(fotos.getByText('Sacar foto')).toBeHidden();
});
