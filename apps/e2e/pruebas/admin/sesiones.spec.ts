import { expect, test, type Page } from '@playwright/test';
import { ADMIN_E2E, URL_WEB } from '../../configuracion';
import { guardarSesion, vencerAcceso } from '../../sesion';

/** Abre el listado de productos y comprueba que la sesión sigue activa. */
async function comprobarSesionActiva(pagina: Page): Promise<void> {
  await pagina.goto(`${URL_WEB}/admin/productos`);
  await expect(pagina.getByRole('heading', { level: 1, name: 'Productos' })).toBeVisible();
}

// Renovar cambia los tokens: se guardan los últimos para que los tests siguientes no usen unos ya reemplazados
test.afterEach(({ context }) => guardarSesion(context));

test('la compu y el celular tienen sesiones independientes, y salir cierra solo la propia', async ({
  page: compu,
  context: contextoCompu,
  browser,
}) => {
  const contextoCelular = await browser.newContext({ storageState: { cookies: [], origins: [] } });
  const celular = await contextoCelular.newPage();
  await celular.goto(`${URL_WEB}/admin/ingresar`);
  await celular.getByLabel('Email').fill(ADMIN_E2E.email);
  await celular.getByLabel('Contraseña').fill(ADMIN_E2E.contrasena);
  await celular.getByRole('button', { name: 'Ingresar' }).click();
  await expect(celular.getByText('¿Qué querés actualizar hoy?')).toBeVisible();

  // Cada dispositivo renueva su sesión sin cerrar la del otro
  await vencerAcceso(contextoCompu);
  await comprobarSesionActiva(compu);
  await vencerAcceso(contextoCelular);
  await comprobarSesionActiva(celular);

  // Al salir con algo sin guardar pregunta, y si acepta no queda ningún borrador en ese dispositivo
  await celular.goto(`${URL_WEB}/admin/productos/nuevo`);
  await celular.getByLabel('Nombre', { exact: true }).fill('Borrador del celular');
  const pregunta = celular.waitForEvent('dialog').then(async (dialogo) => {
    await dialogo.accept();
    return dialogo.message();
  });

  const cookiesAntesDeSalir = await contextoCelular.cookies();
  await celular.getByRole('button', { name: 'Salir' }).click();
  expect(await pregunta).toContain('se van a perder');
  await expect(celular).toHaveURL(/\/admin\/ingresar/);
  expect(await celular.evaluate(() => Object.keys(localStorage).filter((clave) => clave.startsWith('alpi-borrador')))).toEqual([]);

  // El token del celular ya no sirve, ni siquiera si alguien se lo había copiado
  await contextoCelular.addCookies(cookiesAntesDeSalir.filter((cookie) => cookie.name === 'alpi_refresh'));
  await celular.goto(`${URL_WEB}/admin/productos`);
  await expect(celular).toHaveURL(/\/admin\/ingresar/);

  await vencerAcceso(contextoCompu);
  await comprobarSesionActiva(compu);
  await contextoCelular.close();
});

test('un corte de señal al renovar la sesión no saca del formulario', async ({ page, context }) => {
  await page.goto('/admin/productos/nuevo');
  await page.getByLabel('Nombre', { exact: true }).fill('Mate con mala señal');
  await page.getByLabel('Categoría').selectOption({ label: 'Mates' });
  await page.getByLabel('SKU (código)').fill('MATE-SENAL');
  await page.getByLabel('Nombre (color o modelo)').fill('Único');
  await page.getByLabel('Precio ($)', { exact: true }).fill('12000');
  await page.getByLabel('Stock').fill('5');
  // Oculto: así no cambia el catálogo que miran otros tests
  await page.getByLabel('Visible en la tienda').uncheck();

  await vencerAcceso(context);
  await page.route('**/api/auth/refrescar', (ruta) => ruta.abort());
  await page.getByRole('button', { name: 'Crear producto' }).click();
  await expect(page.getByText('Lo que escribiste sigue acá.')).toBeVisible();
  await expect(page).toHaveURL(/\/admin\/productos\/nuevo/);
  await expect(page.getByLabel('Nombre', { exact: true })).toHaveValue('Mate con mala señal');

  await page.unroute('**/api/auth/refrescar');
  await page.getByRole('button', { name: 'Crear producto' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Mate con mala señal' })).toBeVisible();
});

test('salir sin señal avisa que la sesión sigue abierta', async ({ page }) => {
  await page.goto('/admin');
  await page.route('**/api/auth/salir', (ruta) => ruta.abort());
  await page.getByRole('button', { name: 'Salir' }).click();
  await expect(page.getByText('No pudimos cerrar la sesión')).toBeVisible();
  await expect(page.getByText('¿Qué querés actualizar hoy?')).toBeVisible();
});
