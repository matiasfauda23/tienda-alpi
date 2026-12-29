import { expect, test, type Page } from '@playwright/test';
import { TERMO } from '../../datos';
import { crearFotoLiviana, dibujarFoto, leerMedidasJpg, simularFotos } from '../../fotos';
import { exigirAltoParaTocar, exigirSinDeslizarDeCostado } from '../../pantalla';

/** Abre el producto y devuelve el campo para elegir fotos. */
async function abrirFotos(page: Page) {
  await page.goto('/admin/productos');
  await page.getByRole('link', { name: TERMO.nombre }).click();
  await expect(page.getByRole('heading', { name: /^Fotos/ })).toBeVisible();
  return page.getByLabel('Elegir de la galería');
}

test('si una foto falla suben las demás, dice cuál fue y se puede reintentar', async ({ page }) => {
  const recibidas = await simularFotos(page, { falla: (numero) => numero === 2 });
  const campo = await abrirFotos(page);
  await campo.setInputFiles(['uno.jpg', 'dos.jpg', 'tres.jpg'].map(crearFotoLiviana));

  await expect(page.getByText('Subimos 2 de 3 fotos.')).toBeVisible();
  await expect(page.locator('#fotos').getByRole('alert')).toContainText('"dos.jpg"');
  await expect(page.getByRole('heading', { name: 'Fotos (2/10)' })).toBeVisible();

  await page.getByRole('button', { name: 'Reintentar' }).click();
  await expect(page.getByText('Foto subida.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Fotos (3/10)' })).toBeVisible();
  await expect(page.locator('#fotos').getByRole('alert')).toHaveCount(0);
  expect(recibidas.map(({ nombre }) => nombre)).toEqual(['uno.jpg', 'dos.jpg', 'tres.jpg', 'dos.jpg']);
});

test('el aviso del máximo no tapa el error de una foto', async ({ page }) => {
  await simularFotos(page, { fotosPrevias: 7, falla: (numero) => numero === 1 });
  const campo = await abrirFotos(page);
  await campo.setInputFiles(['a.jpg', 'b.jpg', 'c.jpg', 'd.jpg', 'e.jpg'].map(crearFotoLiviana));

  await expect(page.getByText('Subimos 2 de 3 fotos.')).toBeVisible();
  await expect(page.getByText('Quedaron 2 fotos afuera: un producto puede tener hasta 10.')).toBeVisible();
  await expect(page.locator('#fotos').getByRole('alert')).toContainText('"a.jpg"');
});

test('un archivo que no es una foto no frena a los demás', async ({ page }) => {
  await simularFotos(page);
  const campo = await abrirFotos(page);
  await campo.setInputFiles([
    { name: 'precios.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF') },
    crearFotoLiviana('mate.jpg'),
  ]);
  await expect(page.getByText('Subimos 1 de 2 fotos.')).toBeVisible();
  await expect(page.locator('#fotos').getByRole('alert')).toContainText('"precios.pdf" no se puede subir');
  await expect(page.getByRole('button', { name: 'Reintentar' })).toHaveCount(0);
});

test('"Sacar foto" abre la cámara trasera y sube la foto', async ({ page }) => {
  const recibidas = await simularFotos(page);
  const galeria = await abrirFotos(page);
  const camara = page.getByLabel('Sacar foto');
  // Con "capture" y solo imágenes, Chrome en Android abre la cámara en vez del selector de fotos
  await expect(camara).toHaveAttribute('capture', 'environment');
  await expect(camara).toHaveAttribute('accept', 'image/*');
  await expect(galeria).toHaveAttribute('accept', 'image/*');
  await expect(galeria).not.toHaveAttribute('capture');
  for (const texto of ['Sacar foto', 'Elegir de la galería']) {
    await exigirAltoParaTocar(page.locator('#fotos label', { hasText: texto }));
  }
  await exigirSinDeslizarDeCostado(page);

  await camara.setInputFiles(crearFotoLiviana('1767034800000.jpg'));
  await expect(page.getByText('Foto subida.')).toBeVisible();
  expect(recibidas.map(({ nombre }) => nombre)).toEqual(['1767034800000.jpg']);
});

test('un GIF no se sube y el aviso dice qué formatos sirven, también en el banner', async ({ page }) => {
  const recibidas = await simularFotos(page);
  const gif = { name: 'baile.gif', mimeType: 'image/gif', buffer: Buffer.from('GIF89a') };
  const aviso = '"baile.gif" no se puede subir: tiene que ser una foto JPG, PNG, WebP, AVIF o HEIC.';
  await (await abrirFotos(page)).setInputFiles(gif);
  await expect(page.locator('#fotos').getByRole('alert')).toHaveText(aviso);
  expect(recibidas).toHaveLength(0);

  await page.goto('/admin/contenido');
  const banner = page.locator('input[type="file"]');
  await expect(banner).toHaveAttribute('accept', 'image/*');
  await banner.setInputFiles(gif);
  await expect(page.getByText(aviso)).toBeVisible();
});

test('los botones de cada foto se tocan cómodo', async ({ page }) => {
  await simularFotos(page, { fotosPrevias: 3 });
  await abrirFotos(page);
  const segunda = page.locator('#fotos').getByRole('listitem').nth(1);
  for (const nombre of ['Mover a la izquierda', 'Mover a la derecha', 'Hacer principal', 'Eliminar']) {
    await exigirAltoParaTocar(segunda.getByRole('button', { name: nombre }));
  }
  await exigirSinDeslizarDeCostado(page);
});

const LIMITE_API = 10 * 1024 * 1024;

test('una foto de más de 10 MB se achica a 2000 px y sube', async ({ page }) => {
  const recibidas = await simularFotos(page);
  const campo = await abrirFotos(page);
  const pesada = await dibujarFoto(page, { nombre: 'camara.jpg', tipo: 'image/jpeg', ancho: 4000, alto: 3000, ruido: true });
  expect(pesada.buffer.length).toBeGreaterThan(LIMITE_API);
  await campo.setInputFiles(pesada);
  await expect(page.getByText('Foto subida.')).toBeVisible();
  expect(leerMedidasJpg(recibidas[0].contenido)).toEqual({ ancho: 2000, alto: 1500 });
  expect(recibidas[0].contenido.length).toBeLessThan(LIMITE_API);
});

test('un PNG liviano sube igual, y uno de más de 2000 px se convierte a JPG', async ({ page }) => {
  const recibidas = await simularFotos(page);
  const campo = await abrirFotos(page);
  const liviano = await dibujarFoto(page, { nombre: 'logo.png', tipo: 'image/png', ancho: 600, alto: 600 });
  const grande = await dibujarFoto(page, { nombre: 'cartel.png', tipo: 'image/png', ancho: 2400, alto: 1200 });
  await campo.setInputFiles([liviano, grande]);
  await expect(page.getByText('Subimos las 2 fotos.')).toBeVisible();
  expect(recibidas[0]).toMatchObject({ nombre: 'logo.png', tipo: 'image/png' });
  expect(recibidas[0].contenido.equals(liviano.buffer)).toBe(true);
  expect(recibidas[1]).toMatchObject({ nombre: 'cartel.jpg', tipo: 'image/jpeg' });
  expect(leerMedidasJpg(recibidas[1].contenido)).toEqual({ ancho: 2000, alto: 1000 });
});

test('un HEIC que el navegador no abre sube original, y si es muy pesado explica qué hacer', async ({ page }) => {
  const recibidas = await simularFotos(page);
  const campo = await abrirFotos(page);
  const heic = (name: string, peso: number) => ({ name, mimeType: 'image/heic', buffer: Buffer.alloc(peso, 1) });
  await campo.setInputFiles([heic('IMG_1234.heic', 14 * 1024 * 1024), heic('IMG_0001.heic', 50_000)]);
  await expect(page.getByText('Subimos 1 de 2 fotos.')).toBeVisible();
  expect(recibidas.map(({ nombre }) => nombre)).toEqual(['IMG_0001.heic']);
  const aviso = page.locator('#fotos').getByRole('alert');
  await expect(aviso).toContainText('"IMG_1234.heic" es muy pesada (14 MB) y no pudimos achicarla.');
  await expect(aviso).toContainText('Ajustes → Cámara → Formatos');
  await exigirSinDeslizarDeCostado(page);
});

test('la foto del banner también se achica', async ({ page }) => {
  await page.goto('/admin/contenido');
  await expect(page.getByText('Foto del inicio')).toBeVisible();
  const envio = page.waitForRequest((pedido) => pedido.url().endsWith('/banner/imagen') && pedido.method() === 'POST');
  await page.route('**/banner/imagen', (pedido) => pedido.abort());
  const foto = await dibujarFoto(page, { nombre: 'frente.png', tipo: 'image/png', ancho: 3000, alto: 1000 });
  await page.locator('input[type="file"]').setInputFiles(foto);
  expect((await envio).postDataBuffer()?.subarray(0, 500).toString('latin1')).toContain('filename="frente.jpg"');
});

test('si la foto se guardó pero se cortó la señal, reintentar no la duplica', async ({ page }) => {
  const recibidas = await simularFotos(page, { fotosPrevias: 9, pierdeRespuesta: (numero) => numero === 1 });
  const campo = await abrirFotos(page);
  await campo.setInputFiles(crearFotoLiviana('mate.jpg'));
  await expect(page.locator('#fotos').getByRole('alert')).toContainText('"mate.jpg"');

  await page.getByRole('button', { name: 'Reintentar' }).click();
  await expect(page.getByText('Foto subida.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Fotos (10/10)' })).toBeVisible();
  expect(recibidas[1].id).toBe(recibidas[0].id);
});

test('si la respuesta de otra foto muestra que la perdida se guardó, no la da por fallida', async ({ page }) => {
  await simularFotos(page, { pierdeRespuesta: (numero) => numero === 1 });
  const campo = await abrirFotos(page);
  await campo.setInputFiles(['uno.jpg', 'dos.jpg'].map(crearFotoLiviana));
  await expect(page.getByText('Subimos las 2 fotos.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Fotos (2/10)' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Reintentar' })).toHaveCount(0);
});
