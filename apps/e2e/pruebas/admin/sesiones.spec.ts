import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { ADMIN_E2E, URL_WEB } from '../../configuracion';

/** Borra solo la cookie de acceso, como si hubieran pasado los 15 minutos: el panel tiene que renovar la sesión. */
async function vencerAcceso(contexto: BrowserContext): Promise<void> {
  await contexto.clearCookies({ name: 'alpi_acceso' });
}

/** Abre el listado de productos y comprueba que la sesión sigue activa. */
async function comprobarSesionActiva(pagina: Page): Promise<void> {
  await pagina.goto(`${URL_WEB}/admin/productos`);
  await expect(pagina.getByRole('heading', { level: 1, name: 'Productos' })).toBeVisible();
}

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

  const cookiesAntesDeSalir = await contextoCelular.cookies();
  await celular.getByRole('button', { name: 'Salir' }).click();
  await expect(celular).toHaveURL(/\/admin\/ingresar/);

  // El token del celular ya no sirve, ni siquiera si alguien se lo había copiado
  await contextoCelular.addCookies(cookiesAntesDeSalir.filter((cookie) => cookie.name === 'alpi_refresh'));
  await celular.goto(`${URL_WEB}/admin/productos`);
  await expect(celular).toHaveURL(/\/admin\/ingresar/);

  await vencerAcceso(contextoCompu);
  await comprobarSesionActiva(compu);
  await contextoCelular.close();
});
