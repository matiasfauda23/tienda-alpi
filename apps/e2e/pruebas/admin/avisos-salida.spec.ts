import { expect, test, type Page } from '@playwright/test';
import { MATE } from '../../datos';

/** Hace algo que abre una pregunta, la responde y devuelve su tipo y su texto. */
async function responder(page: Page, accion: () => Promise<unknown>, aceptar: boolean) {
  const pregunta = page.waitForEvent('dialog').then(async (dialogo) => {
    const datos = { tipo: dialogo.type(), mensaje: dialogo.message() };
    await (aceptar ? dialogo.accept() : dialogo.dismiss());
    return datos;
  });
  await accion();
  return pregunta;
}

test('con cambios sin guardar pregunta antes de ir a otra sección, y el borrador queda', async ({ page }) => {
  await page.goto('/admin/productos/nuevo');
  const nombre = page.getByLabel('Nombre', { exact: true });
  const escalas = page.getByRole('navigation', { name: 'Panel' }).getByRole('link', { name: 'Escalas' });
  await nombre.fill('Mate sin guardar');

  const { mensaje } = await responder(page, () => escalas.click(), false);
  expect(mensaje).toContain('los vas a encontrar cuando vuelvas');
  await expect(page).toHaveURL(/\/admin\/productos\/nuevo/);
  await expect(nombre).toHaveValue('Mate sin guardar');

  await responder(page, () => escalas.click(), true);
  await expect(page).toHaveURL(/\/admin\/escalas/);
  await page.goto('/admin/productos/nuevo');
  await expect(nombre).toHaveValue('Mate sin guardar');

  // Cancelar pregunta y, si acepta, descarta el borrador
  const cancelar = page.getByRole('link', { name: 'Cancelar' });
  await responder(page, () => cancelar.click(), false);
  await expect(nombre).toHaveValue('Mate sin guardar');
  await responder(page, () => cancelar.click(), true);
  await expect(page).toHaveURL(/\/admin\/productos$/);
  await page.goto('/admin/productos/nuevo');
  await expect(nombre).toHaveValue('');
});

test('el navegador avisa al recargar solo si hay cambios sin guardar', async ({ page }) => {
  const avisos: string[] = [];
  page.on('dialog', async (dialogo) => {
    avisos.push(dialogo.type());
    await dialogo.accept();
  });

  await page.goto('/admin/contenido');
  const tiktok = page.locator('#contacto').getByLabel(/^TikTok/);
  const original = await tiktok.inputValue();
  await tiktok.click();
  await page.reload();
  expect(avisos).toEqual([]);

  await tiktok.click();
  await tiktok.fill('sin_guardar');
  await page.reload();
  expect(avisos).toEqual(['beforeunload']);

  // Al dejarlo como estaba ya no hay nada que avisar
  await tiktok.click();
  await tiktok.fill(original);
  await page.reload();
  expect(avisos).toHaveLength(1);
});

test('las categorías no guardan borrador: el aviso aclara que se pierde', async ({ page }) => {
  await page.goto('/admin/productos/categorias');
  const nueva = page.getByLabel('Nueva categoría');
  await nueva.fill('Yerberas');

  const volver = page.getByRole('link', { name: '← Productos' });
  const { mensaje } = await responder(page, () => volver.click(), false);
  expect(mensaje).toContain('se van a perder');
  await expect(nueva).toHaveValue('Yerberas');
});

test('Salir avisa por los precios sin guardar aunque su tabla esté cerrada', async ({ page }) => {
  await page.goto('/admin/productos');
  await page.getByRole('link', { name: MATE.nombre }).click();
  await page.getByRole('button', { name: 'Precios por escala' }).first().click();
  await page.getByLabel('Precio fijo para Mayorista').fill('8500');
  await page.getByRole('button', { name: 'Ocultar precios por escala' }).click();

  const { mensaje } = await responder(page, () => page.getByRole('button', { name: 'Salir' }).click(), false);
  expect(mensaje).toContain('se van a perder');
  await page.getByRole('button', { name: 'Precios por escala' }).first().click();
  await expect(page.getByLabel('Precio fijo para Mayorista')).toHaveValue('8500');
});

test('Salir desde otra sección avisa que se borran los borradores', async ({ page }) => {
  await page.goto('/admin/productos/nuevo');
  await page.getByLabel('Nombre', { exact: true }).fill('Mate a medio cargar');
  const inicio = page.getByRole('navigation', { name: 'Panel' }).getByRole('link', { name: 'Inicio' });
  await responder(page, () => inicio.click(), true);
  await expect(page).toHaveURL(/\/admin$/);

  const { mensaje } = await responder(page, () => page.getByRole('button', { name: 'Salir' }).click(), false);
  expect(mensaje).toContain('se van a perder');
  await expect(page).toHaveURL(/\/admin$/);
});

test('si un formulario queda sin cambios, el navegador sigue avisando por los demás', async ({ page }) => {
  await page.goto('/admin/productos/categorias');
  await page.getByLabel('Nueva categoría').fill('Yerberas');
  const orden = page.getByLabel(/^Orden/).first();
  const original = await orden.inputValue();
  await orden.fill('9');
  await orden.fill(original);

  const { tipo } = await responder(page, () => page.reload(), true);
  expect(tipo).toBe('beforeunload');
});
