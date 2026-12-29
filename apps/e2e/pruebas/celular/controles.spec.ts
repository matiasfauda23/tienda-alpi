import { expect, test, type Page } from '@playwright/test';
import { MATE } from '../../datos';
import { exigirSinDeslizarDeCostado } from '../../pantalla';

const ALTO_MINIMO = 44;
const LETRA_MINIMA = 16;
const PANTALLAS = [
  { nombre: 'productos', ruta: '/admin/productos', listo: MATE.nombre },
  { nombre: 'producto nuevo', ruta: '/admin/productos/nuevo', listo: 'Datos del producto' },
  { nombre: 'categorías', ruta: '/admin/productos/categorias', listo: 'Nueva categoría' },
  { nombre: 'escalas', ruta: '/admin/escalas', listo: 'Guardar escalas' },
  { nombre: 'contenido', ruta: '/admin/contenido', listo: 'Pregunta 1' },
  { nombre: 'Excel', ruta: '/admin/planillas', listo: 'Descargar planilla' },
];

/** Devuelve los botones y campos a la vista que son bajos para el dedo o tienen letra chica (el iPhone hace zoom). */
async function buscarControlesChicos(page: Page): Promise<string[]> {
  return page.locator('main').evaluate(
    (main, { alto, letra }) =>
      Array.from(main.querySelectorAll<HTMLElement>('button, select, textarea, input:not([type="checkbox"]):not(.sr-only)'))
        .filter((control) => control.checkVisibility())
        .filter((control) => {
          // Los botones y el selector de color no abren el teclado, así que no provocan zoom
          const provocaZoom = !control.matches('button, input[type="color"]');
          const esBajo = Math.round(control.getBoundingClientRect().height) < alto;
          return esBajo || (provocaZoom && parseFloat(getComputedStyle(control).fontSize) < letra);
        })
        .map((control) => control.outerHTML.slice(0, 160)),
    { alto: ALTO_MINIMO, letra: LETRA_MINIMA },
  );
}

for (const { nombre, ruta, listo } of PANTALLAS) {
  test(`los botones y campos de ${nombre} se tocan cómodo y no provocan zoom`, async ({ page }) => {
    await page.goto(ruta);
    await expect(page.locator('main').getByText(listo).first()).toBeVisible();
    expect(await buscarControlesChicos(page)).toEqual([]);
    await exigirSinDeslizarDeCostado(page);
  });
}

test('al editar un producto, "Eliminar" queda lejos de "Guardar" y todo se toca cómodo', async ({ page }) => {
  await page.goto('/admin/productos');
  await page.getByRole('link', { name: MATE.nombre }).click();
  await page.getByRole('button', { name: /^Negro/ }).click();
  await page.getByRole('button', { name: 'Precios por escala' }).click();
  await expect(page.getByLabel('Precio fijo para Mayorista')).toBeVisible();
  expect(await buscarControlesChicos(page)).toEqual([]);
  await exigirSinDeslizarDeCostado(page);

  const guardar = await page.getByRole('button', { name: 'Guardar variante' }).first().boundingBox();
  const eliminar = await page.getByRole('button', { name: 'Eliminar' }).first().boundingBox();
  expect((eliminar?.y ?? 0) - ((guardar?.y ?? 0) + (guardar?.height ?? 0))).toBeGreaterThanOrEqual(12);
});
