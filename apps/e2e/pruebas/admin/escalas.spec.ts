import { expect, test, type Page } from '@playwright/test';
import { URL_API, URL_WEB } from '../../configuracion';
import { frenarPedido } from '../../red';

type Escala = { id: string; nombre: string; cantidadMinima: number; porcentajeDescuento: number };

const RUTA_ESCALAS = '**/api/admin/escalas';
let originales: Escala[];

/** Lee las escalas guardadas en la tienda. */
async function leerEscalas(page: Page): Promise<Escala[]> {
  return (await page.request.get(`${URL_API}/escalas`)).json();
}

/** Agrega una escala en el formulario, sin guardarla. */
async function agregarEscala(page: Page, nombre: string): Promise<void> {
  await page.getByRole('button', { name: '+ Agregar escala' }).click();
  await page.getByLabel('Nombre').last().fill(nombre);
  await page.getByLabel('Descuento (%)').last().fill('30');
}

test.beforeEach(async ({ page }) => {
  page.on('dialog', (dialogo) => dialogo.accept());
  originales = await leerEscalas(page);
  await page.goto('/admin/escalas');
});

// Las escalas afectan a toda la tienda: se dejan como estaban para los demás tests
test.afterEach(async ({ page }) => {
  const respuesta = await page.request.put(`${URL_API}/admin/escalas`, {
    data: { escalas: originales },
    headers: { Origin: URL_WEB },
  });
  expect(respuesta.ok()).toBe(true);
});

test('mientras se guardan las escalas no se puede seguir escribiendo', async ({ page }) => {
  await agregarEscala(page, 'Gran distribuidor');
  const soltar = await frenarPedido(page, RUTA_ESCALAS, 'PUT');
  await page.getByRole('button', { name: 'Guardar escalas' }).click();

  await expect(page.getByLabel('Nombre').last()).toBeDisabled();
  await expect(page.getByRole('button', { name: '+ Agregar escala' })).toBeDisabled();

  soltar();
  await expect(page.getByText('Escalas guardadas.')).toBeVisible();
  await expect(page.getByLabel('Nombre').last()).toBeEnabled();
  await expect(page.getByLabel('Nombre').last()).toHaveValue('Gran distribuidor');
});

test('si se guardó pero la respuesta se perdió, volver a guardar no recrea la escala', async ({ page }) => {
  await agregarEscala(page, 'Gran distribuidor');
  await page.route(RUTA_ESCALAS, async (pedido) => {
    await pedido.fetch();
    await pedido.abort();
  });
  await page.getByRole('button', { name: 'Guardar escalas' }).click();
  await expect(page.getByText('Lo que escribiste sigue acá.')).toBeVisible();
  const guardada = (await leerEscalas(page)).find((escala) => escala.nombre === 'Gran distribuidor');
  expect(guardada).toBeDefined();

  await page.unroute(RUTA_ESCALAS);
  await page.reload();
  await page.getByRole('button', { name: 'Recuperar' }).click();
  await page.getByRole('button', { name: 'Guardar escalas' }).click();
  await expect(page.getByText('Escalas guardadas.')).toBeVisible();

  // Conservar el id es lo que conserva sus precios fijos: al borrar una escala, la base también los borra
  expect((await leerEscalas(page)).find((escala) => escala.nombre === 'Gran distribuidor')).toEqual(guardada);
});
