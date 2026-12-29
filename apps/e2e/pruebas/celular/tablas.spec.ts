import { expect, test } from '@playwright/test';
import { MATE, TERMO } from '../../datos';
import { exigirQueEntreALoAncho, exigirSinDeslizarDeCostado } from '../../pantalla';

test('los productos se ven como tarjetas, con el precio, el stock y "Ocultar" a la vista', async ({ page }) => {
  await page.goto('/admin/productos');
  const tarjeta = page.getByRole('table', { name: 'Productos' }).getByRole('row', { name: new RegExp(TERMO.nombre) });
  await expect(tarjeta.getByRole('cell')).toHaveCount(4);
  await exigirQueEntreALoAncho(page, tarjeta.getByText(/^\$/));
  await exigirQueEntreALoAncho(page, tarjeta.getByText('20', { exact: true }));
  await exigirQueEntreALoAncho(page, tarjeta.getByRole('button', { name: 'Ocultar' }));
  await exigirSinDeslizarDeCostado(page);
});

test('los precios por escala muestran el campo y el precio final sin deslizar', async ({ page }) => {
  await page.goto('/admin/productos');
  await page.getByRole('link', { name: MATE.nombre }).click();
  await page.getByRole('button', { name: /^Negro/ }).click();
  await page.getByRole('button', { name: 'Precios por escala' }).click();
  const tarjeta = page.getByRole('table', { name: 'Precios por escala' }).getByRole('row', { name: /Mayorista/ });
  await tarjeta.getByLabel('Precio fijo para Mayorista').fill('8500');
  await exigirQueEntreALoAncho(page, tarjeta.getByLabel('Precio fijo para Mayorista'));
  await exigirQueEntreALoAncho(page, tarjeta.getByText(/^\$\s?8\.500$/));
  await exigirSinDeslizarDeCostado(page);
});

test('la vista previa del Excel muestra el antes y el después de cada dato sin deslizar', async ({ page }) => {
  await page.route('**/api/admin/planillas/vista-previa', async (pedido) => {
    const cambio = { varianteId: 'v1', productoId: 'p1', sku: 'TERMO-ACERO', producto: TERMO.nombre, variante: 'Único' };
    const antes = { precio: 30000, precioOferta: null, stock: 20 };
    const despues = { precio: 32000, precioOferta: 29000, stock: 15 };
    await pedido.fulfill({
      status: 201,
      headers: {
        'access-control-allow-origin': new URL(page.url()).origin,
        'access-control-allow-credentials': 'true',
      },
      json: { cambios: [{ ...cambio, antes, despues }], errores: [], sinCambios: 2 },
    });
  });
  await page.goto('/admin/planillas');
  await page.getByLabel('Elegir planilla').setInputFiles({
    name: 'precios.xlsx',
    mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    buffer: Buffer.from('planilla de prueba'),
  });
  const tarjeta = page.getByRole('table', { name: 'Cambios de la planilla' }).getByRole('row', { name: /TERMO-ACERO/ });
  for (const valor of [/→ \$\s?32\.000/, /→ \$\s?29\.000/, /→ 15/]) {
    await exigirQueEntreALoAncho(page, tarjeta.getByText(valor));
  }
  await exigirSinDeslizarDeCostado(page);
});
