import { writeFile } from 'node:fs/promises';
import type { BrowserContext } from '@playwright/test';
import { RUTA_SESION } from './configuracion';

/** Borra solo la cookie de acceso, como si hubieran pasado los 15 minutos: el panel tiene que renovar la sesión. */
export async function vencerAcceso(contexto: BrowserContext): Promise<void> {
  await contexto.clearCookies({ name: 'alpi_acceso' });
}

/** Guarda las cookies para los tests siguientes, sin lo que haya quedado en localStorage (los borradores). */
export async function guardarSesion(contexto: BrowserContext): Promise<void> {
  await writeFile(RUTA_SESION, JSON.stringify({ cookies: await contexto.cookies(), origins: [] }));
}
