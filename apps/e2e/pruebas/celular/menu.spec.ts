import { expect, test } from '@playwright/test';
import { exigirAltoParaTocar, exigirQueEntreALoAncho, exigirSinDeslizarDeCostado } from '../../pantalla';

const OPCIONES = ['Inicio', 'Productos', 'Escalas', 'Contenido', 'Excel', 'Ver tienda'];

test('el menú del panel muestra todas las secciones sin deslizar', async ({ page }) => {
  await page.goto('/admin');
  const menu = page.getByRole('navigation', { name: 'Panel' });
  await expect(menu.getByRole('link')).toHaveText(OPCIONES);
  for (const opcion of OPCIONES) {
    const enlace = menu.getByRole('link', { name: opcion });
    await exigirQueEntreALoAncho(page, enlace);
    await exigirAltoParaTocar(enlace);
  }
  await exigirAltoParaTocar(page.getByRole('button', { name: 'Salir' }));
  await exigirSinDeslizarDeCostado(page);

  await menu.getByRole('link', { name: 'Excel' }).click();
  await expect(page).toHaveURL(/\/admin\/planillas$/);
  await expect(menu.getByRole('link', { name: 'Excel' })).toHaveAttribute('aria-current', 'page');
});
