import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ErrorDeApiAdmin, ErrorDeConexion, ErrorDeSesion, extraerMensajeDeError, pedirAdmin } from './cliente-admin';

const URL_API = 'http://api.prueba/api';

/** Arma una respuesta JSON simulada. */
function responder(estado: number, cuerpo?: unknown): Response {
  return new Response(cuerpo === undefined ? null : JSON.stringify(cuerpo), { status: estado });
}

/** Devuelve las rutas que se pidieron al fetch simulado. */
function rutasPedidas(simulado: ReturnType<typeof vi.fn>): string[] {
  return simulado.mock.calls.map(([url]) => String(url).replace(URL_API, ''));
}

beforeEach(() => {
  vi.stubEnv('NEXT_PUBLIC_API_URL', URL_API);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('pedirAdmin', () => {
  it('devuelve el JSON y manda las cookies', async () => {
    const simulado = vi.fn().mockResolvedValue(responder(200, { ok: true }));
    vi.stubGlobal('fetch', simulado);

    await expect(pedirAdmin('/admin/productos')).resolves.toEqual({ ok: true });
    expect(simulado.mock.calls[0][1]).toMatchObject({ credentials: 'include' });
  });

  it('si el acceso venció, refresca y reintenta', async () => {
    const simulado = vi
      .fn()
      .mockResolvedValueOnce(responder(401))
      .mockResolvedValueOnce(responder(200))
      .mockResolvedValueOnce(responder(200, { datos: 1 }));
    vi.stubGlobal('fetch', simulado);

    await expect(pedirAdmin('/admin/productos')).resolves.toEqual({ datos: 1 });
    expect(rutasPedidas(simulado)).toEqual(['/admin/productos', '/auth/refrescar', '/admin/productos']);
  });

  it('si el refresh falla, lanza ErrorDeSesion', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(responder(401)));
    await expect(pedirAdmin('/admin/productos')).rejects.toBeInstanceOf(ErrorDeSesion);
  });

  it('un login fallido es un error común, sin intentar refrescar', async () => {
    const simulado = vi.fn().mockResolvedValue(responder(401, { message: 'Credenciales inválidas' }));
    vi.stubGlobal('fetch', simulado);

    const promesa = pedirAdmin('/auth/login', { metodo: 'POST', cuerpo: {} });
    await expect(promesa).rejects.toBeInstanceOf(ErrorDeApiAdmin);
    await expect(promesa).rejects.toMatchObject({ estado: 401, message: 'Credenciales inválidas' });
    expect(rutasPedidas(simulado)).toEqual(['/auth/login']);
  });

  it('varios pedidos vencidos a la vez comparten un solo refresh', async () => {
    let sesionRenovada = false;
    const simulado = vi.fn(async (url: string) => {
      if (url.endsWith('/auth/refrescar')) {
        await new Promise((resolver) => setTimeout(resolver, 10));
        sesionRenovada = true;
        return responder(200);
      }
      return sesionRenovada ? responder(200, []) : responder(401);
    });
    vi.stubGlobal('fetch', simulado);

    await Promise.all([pedirAdmin('/admin/productos'), pedirAdmin('/admin/escalas')]);
    expect(rutasPedidas(simulado).filter((ruta) => ruta === '/auth/refrescar')).toHaveLength(1);
  });
});

describe('renovación de la sesión', () => {
  /** Simula la API: el acceso está vencido hasta que la renovación responde 200. */
  function simularApi(renovaciones: (() => Promise<Response>)[]) {
    let renovada = false;
    const pendientes = [...renovaciones];
    const simulado = vi.fn(async (url: string) => {
      if (!url.endsWith('/auth/refrescar')) return renovada ? responder(200, { ok: true }) : responder(401);
      const respuesta = await (pendientes.shift() ?? renovaciones[renovaciones.length - 1])();
      renovada = respuesta.ok;
      return respuesta;
    });
    vi.stubGlobal('fetch', simulado);
    return simulado;
  }

  const sinRed = () => Promise.reject(new TypeError('Failed to fetch'));
  const contarRenovaciones = (simulado: ReturnType<typeof vi.fn>) =>
    rutasPedidas(simulado).filter((ruta) => ruta === '/auth/refrescar').length;

  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('un 401 es una sesión inválida: no reintenta', async () => {
    const simulado = simularApi([async () => responder(401)]);

    await expect(pedirAdmin('/admin/productos')).rejects.toBeInstanceOf(ErrorDeSesion);
    expect(contarRenovaciones(simulado)).toBe(1);
  });

  it.each([
    ['un corte de red', sinRed],
    ['demasiados pedidos (429)', async () => responder(429)],
    ['un error del servidor (503)', async () => responder(503)],
  ])('%s no cierra la sesión: reintenta dos veces y avisa que no hay conexión', async (_caso, fallar) => {
    const simulado = simularApi([fallar]);
    const pedido = expect(pedirAdmin('/admin/productos')).rejects.toBeInstanceOf(ErrorDeConexion);

    await vi.runAllTimersAsync();
    await pedido;
    expect(contarRenovaciones(simulado)).toBe(3);
  });

  it('si la conexión vuelve en un reintento, completa el pedido original', async () => {
    simularApi([sinRed, async () => responder(200)]);
    const pedido = expect(pedirAdmin('/admin/productos')).resolves.toEqual({ ok: true });

    await vi.runAllTimersAsync();
    await pedido;
  });

  it('espera como máximo 60 segundos a que la API responda la renovación', async () => {
    const simulado = vi.fn((url: string, opciones: RequestInit) =>
      url.endsWith('/auth/refrescar')
        ? new Promise<Response>((_resolver, rechazar) =>
            opciones.signal?.addEventListener('abort', () => rechazar(new DOMException('Cancelado', 'AbortError'))),
          )
        : Promise.resolve(responder(401)),
    );
    vi.stubGlobal('fetch', simulado);
    const pedido = expect(pedirAdmin('/admin/productos')).rejects.toBeInstanceOf(ErrorDeConexion);

    await vi.advanceTimersByTimeAsync(60_000);
    await pedido;
    expect(contarRenovaciones(simulado)).toBe(1);
  });

  it('un guardado que falla por la red no se repite: podría haberse aplicado', async () => {
    const simulado = vi.fn(sinRed);
    vi.stubGlobal('fetch', simulado);

    await expect(pedirAdmin('/admin/productos', { metodo: 'POST', cuerpo: {} })).rejects.toBeInstanceOf(ErrorDeConexion);
    expect(simulado).toHaveBeenCalledTimes(1);
  });

  it('usa el turno entre pestañas cuando el navegador lo soporta', async () => {
    const pedirTurno = vi.fn((_nombre: string, _opciones: unknown, accion: () => unknown) => Promise.resolve(accion()));
    vi.stubGlobal('navigator', { locks: { request: pedirTurno } });
    simularApi([async () => responder(200)]);

    await expect(pedirAdmin('/admin/productos')).resolves.toEqual({ ok: true });
    expect(pedirTurno).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['no soporta Web Locks', {}],
    ['rechaza el turno', { locks: { request: () => Promise.reject(new DOMException('No permitido', 'SecurityError')) } }],
  ])('renueva igual si el navegador %s', async (_caso, navegador) => {
    vi.stubGlobal('navigator', navegador);
    const simulado = simularApi([async () => responder(200)]);

    await expect(Promise.all([pedirAdmin('/admin/productos'), pedirAdmin('/admin/escalas')])).resolves.toHaveLength(2);
    expect(contarRenovaciones(simulado)).toBe(1);
  });

  it('si otra pestaña no suelta el turno, renueva sin esperarla para siempre', async () => {
    const pedirTurno = (_nombre: string, { signal }: { signal: AbortSignal }) =>
      new Promise((_resolver, rechazar) => signal.addEventListener('abort', () => rechazar(signal.reason)));
    vi.stubGlobal('navigator', { locks: { request: pedirTurno } });
    simularApi([async () => responder(200)]);
    const pedido = expect(pedirAdmin('/admin/productos')).resolves.toEqual({ ok: true });

    await vi.advanceTimersByTimeAsync(10_000);
    await pedido;
  });
});

describe('extraerMensajeDeError', () => {
  it('une los mensajes de validación y tiene un mensaje por defecto', () => {
    expect(extraerMensajeDeError({ message: ['nombre vacío', 'precio inválido'] }, 400)).toBe(
      'nombre vacío. precio inválido',
    );
    expect(extraerMensajeDeError(null, 500)).toBe('Error 500 al comunicarse con el servidor.');
  });
});
