import type { Page } from '@playwright/test';

/** Frena los pedidos de un método a una ruta, como con mala señal, hasta que se llama a la función devuelta. */
export async function frenarPedido(page: Page, ruta: string, metodo: string): Promise<() => void> {
  let soltar = () => {};
  const espera = new Promise<void>((resolver) => {
    soltar = resolver;
  });
  await page.route(ruta, async (pedido) => {
    if (pedido.request().method() === metodo) await espera;
    await pedido.continue();
  });
  return () => soltar();
}
