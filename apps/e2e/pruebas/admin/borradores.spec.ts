import { expect, test } from '@playwright/test';
import { CONTACTO, MATE } from '../../datos';
import { URL_API, URL_WEB } from '../../configuracion';

const RECUPERADO = 'Recuperamos lo que habías escrito.';
const PREGUNTA = 'Hay un borrador anterior de este formulario. ¿Lo recuperás o lo descartás?';


test.beforeEach(({ page }) => {
  page.on('dialog', (dialogo) => dialogo.accept());
});

test('un producto nuevo a medio cargar se recupera al recargar, y se puede descartar', async ({ page }) => {
  await page.goto('/admin/productos/nuevo');
  await page.getByLabel('Nombre', { exact: true }).fill('Mate a medio cargar');
  await page.getByLabel('Precio ($)', { exact: true }).fill('9000');
  await page.reload();

  await expect(page.getByText(RECUPERADO)).toBeVisible();
  await expect(page.getByLabel('Nombre', { exact: true })).toHaveValue('Mate a medio cargar');
  await expect(page.getByLabel('Precio ($)', { exact: true })).toHaveValue('9000');

  await page.getByRole('button', { name: 'Descartar' }).click();
  await expect(page.getByLabel('Nombre', { exact: true })).toHaveValue('');
  await page.reload();
  await expect(page.getByLabel('Nombre', { exact: true })).toHaveValue('');
  await expect(page.getByText(RECUPERADO)).toHaveCount(0);
});

test('si la sesión vence al guardar, después de volver a entrar no se perdió nada', async ({ page, context }) => {
  await page.goto('/admin/productos/nuevo');
  await page.getByLabel('Nombre', { exact: true }).fill('Mate con sesión vencida');
  await page.getByLabel('Categoría').selectOption({ label: 'Mates' });
  await page.getByLabel('SKU (código)').fill('MATE-VENCIDA');
  await page.getByLabel('Nombre (color o modelo)').fill('Único');
  await page.getByLabel('Precio ($)', { exact: true }).fill('12000');
  await page.getByLabel('Stock').fill('5');
  await page.getByLabel('Visible en la tienda').uncheck();

  const cookies = await context.cookies();
  await context.clearCookies();
  await page.getByRole('button', { name: 'Crear producto' }).click();
  await expect(page).toHaveURL(/\/admin\/ingresar\?volver=/);
  await expect(page.getByText('Tu sesión venció.')).toBeVisible();

  // Devolver las cookies equivale a volver a entrar, sin gastar uno de los 5 ingresos permitidos cada 15 minutos
  await context.addCookies(cookies);
  await page.goto('/admin/productos/nuevo');
  await expect(page.getByText(RECUPERADO)).toBeVisible();
  await page.getByRole('button', { name: 'Crear producto' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Mate con sesión vencida' })).toBeVisible();

  await page.goto('/admin/productos/nuevo');
  await expect(page.getByLabel('Nombre', { exact: true })).toHaveValue('');
  await expect(page.getByText(RECUPERADO)).toHaveCount(0);
});

test('en la edición se recuperan los datos, las variantes y los precios por escala', async ({ page }) => {
  await page.goto('/admin/productos');
  await page.getByRole('link', { name: MATE.nombre }).click();
  await expect(page.getByRole('heading', { level: 1, name: MATE.nombre })).toBeVisible();

  await page.getByLabel(/^Descripción/).fill('Descripción sin guardar');
  await page.getByLabel('Stock').first().fill('77');
  await page.getByRole('button', { name: 'Precios por escala' }).first().click();
  await page.getByLabel('Precio fijo para Mayorista').fill('8500');
  await page.getByRole('button', { name: '+ Agregar variante' }).click();
  await page.getByLabel('SKU (código)').last().fill('MATE-IMP-ROJO');
  await page.reload();

  await expect(page.getByText(RECUPERADO)).toHaveCount(4);
  await expect(page.getByLabel(/^Descripción/)).toHaveValue('Descripción sin guardar');
  await expect(page.getByLabel('Stock').first()).toHaveValue('77');
  await expect(page.getByLabel('Precio fijo para Mayorista')).toHaveValue('8500');
  await expect(page.getByLabel('SKU (código)').last()).toHaveValue('MATE-IMP-ROJO');

  // Guardar una parte borra solo su borrador
  await page.getByRole('button', { name: 'Guardar precios' }).click();
  await expect(page.getByText('Precios guardados.')).toBeVisible();
  await page.getByRole('button', { name: 'Quitar todos (usar solo %)' }).click();
  await page.getByRole('button', { name: 'Guardar precios' }).click();
  await expect(page.getByText('Precios guardados.')).toBeVisible();
  await page.reload();
  await expect(page.getByText(RECUPERADO)).toHaveCount(3);
});

test('las escalas y el contenido se recuperan, y al guardar se borra el borrador', async ({ page }) => {
  await page.goto('/admin/escalas');
  await page.getByRole('button', { name: '+ Agregar escala' }).click();
  await page.getByLabel('Nombre').last().fill('Escala sin guardar');
  await page.reload();
  await expect(page.getByLabel('Nombre').last()).toHaveValue('Escala sin guardar');
  await expect(page.getByText(RECUPERADO)).toBeVisible();

  await page.goto('/admin/contenido');
  const contacto = page.locator('#contacto');
  await contacto.getByLabel(/^TikTok/).fill('alpi.mates');
  await page.locator('#preguntas').getByRole('button', { name: '+ Agregar pregunta' }).click();
  await page.locator('#preguntas').getByLabel('Pregunta', { exact: true }).last().fill('¿Pregunta sin guardar?');
  await page.reload();
  await expect(page.getByText(RECUPERADO)).toHaveCount(2);
  await expect(contacto.getByLabel(/^TikTok/)).toHaveValue('alpi.mates');

  await contacto.getByRole('button', { name: 'Guardar' }).click();
  await expect(contacto.getByText('Cambios guardados.')).toBeVisible();
  await page.reload();
  await expect(contacto.getByLabel(/^TikTok/)).toHaveValue('alpi.mates');
  await expect(page.getByText(RECUPERADO)).toHaveCount(1);
});

test('si el dato cambió desde otro dispositivo, pregunta antes de recuperar el borrador', async ({ page }) => {
  await page.goto('/admin/contenido');
  const contacto = page.locator('#contacto');
  const instagram = contacto.getByLabel(/^Instagram/);

  /** Escribe un Instagram sin guardarlo y cambia el email como si fuera desde otro dispositivo. */
  async function dejarBorradorDesactualizado(email: string): Promise<void> {
    await instagram.fill('borrador_viejo');
    const respuesta = await page.request.put(`${URL_API}/admin/contenido/contacto`, {
      data: { ...CONTACTO, email },
      headers: { Origin: URL_WEB },
    });
    expect(respuesta.ok()).toBe(true);
    await page.reload();
    await expect(contacto.getByText(PREGUNTA)).toBeVisible();
    await expect(instagram).toHaveCount(0);
  }

  await dejarBorradorDesactualizado('otro@tiendaalpi.test');
  await contacto.getByRole('button', { name: 'Descartar' }).click();
  await expect(instagram).toHaveValue(CONTACTO.instagram);
  await expect(contacto.getByLabel(/^Email/)).toHaveValue('otro@tiendaalpi.test');

  await dejarBorradorDesactualizado(CONTACTO.email);
  await contacto.getByRole('button', { name: 'Recuperar' }).click();
  await expect(instagram).toHaveValue('borrador_viejo');
  await expect(contacto.getByLabel(/^Email/)).toHaveValue('otro@tiendaalpi.test');
});
