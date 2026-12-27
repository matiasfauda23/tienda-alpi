const RUTAS_SIN_REFRESCO = ['/auth/login', '/auth/refrescar', '/auth/salir'];

/** Tiempo máximo para renovar la sesión, contando los reintentos (la API puede estar despertando). */
const PLAZO_RENOVACION_MS = 60_000;
const PAUSAS_ENTRE_REINTENTOS_MS = [1_000, 3_000];

/** Turno para que dos pestañas no renueven a la vez, y cuánto se espera si otra no lo suelta. */
const NOMBRE_TURNO = 'alpi-renovar-sesion';
const PLAZO_TURNO_MS = 10_000;

type Metodo = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
export type OpcionesPedido = { metodo?: Metodo; cuerpo?: unknown };

/** Error de una llamada del panel, con el código HTTP y el mensaje de la API. */
export class ErrorDeApiAdmin extends Error {
  readonly estado: number;

  constructor(estado: number, mensaje: string) {
    super(mensaje);
    this.name = 'ErrorDeApiAdmin';
    this.estado = estado;
  }
}

/** La sesión no existe o venció del todo: hay que volver a ingresar. */
export class ErrorDeSesion extends Error {
  constructor() {
    super('La sesión expiró. Ingresá de nuevo.');
    this.name = 'ErrorDeSesion';
  }
}

/** No hubo respuesta de la API (sin señal, demora): no dice nada sobre si la sesión sigue siendo válida. */
export class ErrorDeConexion extends Error {
  constructor() {
    super('No se pudo conectar con el servidor.');
    this.name = 'ErrorDeConexion';
  }
}

/** Devuelve la URL pública de la API (Next la copia en el JavaScript del navegador). */
function obtenerUrlApiPublica(): string {
  const url = process.env.NEXT_PUBLIC_API_URL;
  if (!url) throw new Error('Falta la variable NEXT_PUBLIC_API_URL.');
  return url;
}

/** Saca un mensaje legible del error de NestJS ({ message: string | string[] }). */
export function extraerMensajeDeError(cuerpo: unknown, estado: number): string {
  if (typeof cuerpo === 'object' && cuerpo !== null && 'message' in cuerpo) {
    const { message } = cuerpo as { message: unknown };
    if (Array.isArray(message)) return message.filter((m) => typeof m === 'string').join('. ');
    if (typeof message === 'string') return message;
  }
  return `Error ${estado} al comunicarse con el servidor.`;
}

/** Prepara el cuerpo: los formularios con archivos van tal cual; el resto, como JSON. */
function armarCuerpo(cuerpo: unknown): Pick<RequestInit, 'body' | 'headers'> {
  if (cuerpo === undefined) return {};
  if (cuerpo instanceof FormData) return { body: cuerpo };
  return { body: JSON.stringify(cuerpo), headers: { 'Content-Type': 'application/json' } };
}

/** Hace la llamada HTTP del panel con las cookies de sesión; si no hay respuesta, lanza ErrorDeConexion. */
async function llamar(
  ruta: string,
  { metodo = 'GET', cuerpo }: OpcionesPedido,
  senal?: AbortSignal,
): Promise<Response> {
  const url = `${obtenerUrlApiPublica()}${ruta}`;
  try {
    return await fetch(url, {
      method: metodo,
      credentials: 'include',
      cache: 'no-store',
      signal: senal,
      ...armarCuerpo(cuerpo),
    });
  } catch {
    throw new ErrorDeConexion();
  }
}

/** Lee el cuerpo de la respuesta como JSON (o null si viene vacío). */
async function leerCuerpo(respuesta: Response): Promise<unknown> {
  const texto = await respuesta.text();
  if (!texto) return null;
  try {
    return JSON.parse(texto);
  } catch {
    return texto;
  }
}

type ResultadoRenovacion = 'renovada' | 'invalida' | 'sin-respuesta';

let renovacionEnCurso: Promise<ResultadoRenovacion> | null = null;

/** Espera una cantidad de milisegundos. */
function esperar(milisegundos: number): Promise<void> {
  return new Promise((resolver) => setTimeout(resolver, milisegundos));
}

/** Crea una señal que se cancela sola al cumplirse el plazo, y la función para liberarla antes. */
function crearPlazo(milisegundos: number): { senal: AbortSignal; liberar: () => void } {
  const controlador = new AbortController();
  const temporizador = setTimeout(() => controlador.abort(), milisegundos);
  return { senal: controlador.signal, liberar: () => clearTimeout(temporizador) };
}

/** Pide tokens nuevos una vez. Solo un 401 significa que la sesión no sirve; el resto son fallas pasajeras. */
async function intentarRenovacion(senal: AbortSignal): Promise<ResultadoRenovacion> {
  try {
    const respuesta = await llamar('/auth/refrescar', { metodo: 'POST' }, senal);
    if (respuesta.ok) return 'renovada';
    return respuesta.status === 401 ? 'invalida' : 'sin-respuesta';
  } catch {
    return 'sin-respuesta';
  }
}

/** Renueva la sesión y, si falla la conexión, reintenta tras una pausa; en total no supera el plazo máximo. */
async function renovarConReintentos(): Promise<ResultadoRenovacion> {
  const { senal, liberar } = crearPlazo(PLAZO_RENOVACION_MS);
  try {
    let resultado = await intentarRenovacion(senal);
    for (const pausa of PAUSAS_ENTRE_REINTENTOS_MS) {
      if (resultado !== 'sin-respuesta' || senal.aborted) break;
      await esperar(pausa);
      resultado = await intentarRenovacion(senal);
    }
    return resultado;
  } finally {
    liberar();
  }
}

/** Hace que las pestañas renueven de a una; si el navegador no lo soporta o el turno no llega, renueva igual. */
async function renovarPorTurno(): Promise<ResultadoRenovacion> {
  const turnos = globalThis.navigator?.locks;
  if (!turnos) return renovarConReintentos();
  const { senal, liberar } = crearPlazo(PLAZO_TURNO_MS);
  try {
    return await turnos.request(NOMBRE_TURNO, { signal: senal }, renovarConReintentos);
  } catch {
    return renovarConReintentos();
  } finally {
    liberar();
  }
}

/** Renueva la sesión; si ya hay una renovación en curso en esta pestaña, la comparte. */
function renovarSesion(): Promise<ResultadoRenovacion> {
  renovacionEnCurso ??= renovarPorTurno().finally(() => {
    renovacionEnCurso = null;
  });
  return renovacionEnCurso;
}

/** Hace la llamada; si el acceso venció (la API la rechazó sin aplicarla), renueva la sesión y la repite. */
async function llamarConSesion(ruta: string, opciones: OpcionesPedido): Promise<Response> {
  const puedeRefrescar = !RUTAS_SIN_REFRESCO.includes(ruta);
  let respuesta = await llamar(ruta, opciones);
  if (respuesta.status === 401 && puedeRefrescar) {
    const resultado = await renovarSesion();
    if (resultado === 'invalida') throw new ErrorDeSesion();
    if (resultado === 'sin-respuesta') throw new ErrorDeConexion();
    respuesta = await llamar(ruta, opciones);
    if (respuesta.status === 401) throw new ErrorDeSesion();
  }
  return respuesta;
}

/** Lanza ErrorDeApiAdmin con el mensaje de la API si la respuesta no fue exitosa. */
async function verificarRespuesta(respuesta: Response): Promise<void> {
  if (respuesta.ok) return;
  const cuerpo = await leerCuerpo(respuesta);
  throw new ErrorDeApiAdmin(respuesta.status, extraerMensajeDeError(cuerpo, respuesta.status));
}

/** Llama a la API del panel y devuelve el JSON de la respuesta. */
export async function pedirAdmin<T>(ruta: string, opciones: OpcionesPedido = {}): Promise<T> {
  const respuesta = await llamarConSesion(ruta, opciones);
  await verificarRespuesta(respuesta);
  return (await leerCuerpo(respuesta)) as T;
}

/** Descarga un archivo del panel (por ejemplo, la planilla) como Blob. */
export async function descargarAdmin(ruta: string): Promise<Blob> {
  const respuesta = await llamarConSesion(ruta, {});
  await verificarRespuesta(respuesta);
  return respuesta.blob();
}
