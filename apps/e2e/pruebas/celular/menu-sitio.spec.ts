import { expect, test, type Page } from '@playwright/test';
import { exigirAltoParaTocar, exigirQueEntreALoAncho, exigirSinDeslizarDeCostado } from '../../pantalla';

const ENLACES = ['Productos', 'Precios por cantidad', 'Condiciones de venta', 'Preguntas frecuentes'];

/** Ubica las partes del menú del sitio. El botón cambia de nombre según esté abierto o cerrado. */
function ubicarMenu(page: Page) {
  return {
    boton: page.getByRole('button', { name: /^(Abrir|Cerrar) menú$/ }),
    panel: page.getByRole('navigation', { name: 'Principal' }),
  };
}

/** Abre una página del sitio y despliega el menú. */
async function abrirMenu(page: Page, ruta = '/condiciones') {
  await page.goto(ruta);
  const menu = ubicarMenu(page);
  await menu.boton.click();
  await expect(menu.panel).toBeVisible();
  return menu;
}

test('el encabezado entra entero y el menú muestra todos los links', async ({ page }) => {
  await page.goto('/condiciones');
  const { boton, panel } = ubicarMenu(page);
  await expect(panel).toBeHidden();
  await expect(boton).toHaveAccessibleName('Abrir menú');
  await expect(boton).toHaveAttribute('aria-expanded', 'false');
  for (const elemento of [boton, page.getByRole('link', { name: 'Mi pedido' })]) {
    await exigirQueEntreALoAncho(page, elemento);
    await exigirAltoParaTocar(elemento);
  }

  await boton.click();
  await expect(boton).toHaveAccessibleName('Cerrar menú');
  await expect(boton).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator(`[id="${await boton.getAttribute('aria-controls')}"]`)).toBeVisible();
  await expect(panel.getByRole('link')).toHaveText(ENLACES);
  for (const nombre of ENLACES) {
    const enlace = panel.getByRole('link', { name: nombre });
    await exigirQueEntreALoAncho(page, enlace);
    await exigirAltoParaTocar(enlace);
  }
  await exigirSinDeslizarDeCostado(page);
});

test('al elegir un link navega y el menú se cierra', async ({ page }) => {
  const { boton, panel } = await abrirMenu(page);
  await panel.getByRole('link', { name: 'Preguntas frecuentes' }).click();
  await expect(page).toHaveURL(/\/preguntas-frecuentes$/);
  await expect(panel).toBeHidden();
  await expect(boton).toHaveAttribute('aria-expanded', 'false');
});

test('un link a una sección de la misma página cierra el menú y baja hasta ahí', async ({ page }) => {
  const { panel } = await abrirMenu(page, '/');
  await panel.getByRole('link', { name: 'Precios por cantidad' }).click();
  await expect(panel).toBeHidden();
  await expect(page.locator('#precios')).toBeInViewport();
});

test('Escape cierra el menú y devuelve el foco al botón', async ({ page }) => {
  const { boton, panel } = await abrirMenu(page);
  await expect(panel.getByRole('link').first()).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();
  await expect(boton).toBeFocused();
});

test('con Tab el foco no sale del menú mientras está abierto', async ({ page }) => {
  const { boton, panel } = await abrirMenu(page);
  await panel.getByRole('link').last().focus();
  await page.keyboard.press('Tab');
  await expect(boton).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(panel.getByRole('link').last()).toBeFocused();
});

test('tocar afuera cierra el menú sin activar lo que hay debajo', async ({ page }) => {
  const { boton, panel } = await abrirMenu(page);
  const whatsapp = await page.getByRole('link', { name: 'Escribinos por WhatsApp' }).boundingBox();
  await page.touchscreen.tap((whatsapp?.x ?? 0) + 20, (whatsapp?.y ?? 0) + 20);
  await expect(panel).toBeHidden();
  await expect(boton).toBeFocused();
  expect(page.context().pages()).toHaveLength(1);
});

test('la página de fondo no se desliza con el menú abierto', async ({ page }) => {
  const { boton } = await abrirMenu(page, '/');
  const altura = () => page.evaluate(() => window.scrollY);
  await page.mouse.move(180, 600);
  await page.mouse.wheel(0, 500);
  await page.waitForTimeout(300); // Tiempo para que se deslice, si pudiera
  expect(await altura()).toBe(0);

  await boton.click();
  await page.mouse.wheel(0, 500);
  await expect.poll(altura).toBeGreaterThan(0);
});

test('volver atrás con el menú abierto lo cierra', async ({ page }) => {
  await page.goto('/condiciones');
  const { boton, panel } = ubicarMenu(page);
  await boton.click();
  await panel.getByRole('link', { name: 'Preguntas frecuentes' }).click();
  await expect(page).toHaveURL(/\/preguntas-frecuentes$/);
  await boton.click();
  await expect(panel).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/\/condiciones$/);
  await expect(panel).toBeHidden();
});
