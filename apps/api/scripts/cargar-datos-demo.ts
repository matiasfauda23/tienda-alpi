/**
 * Carga datos de demostración en la base LOCAL usando la API (los mismos endpoints que el panel).
 * Uso, con la API levantada: ADMIN_CONTRASENA="..." pnpm datos:demo [email]
 */

const URL_API = process.env.URL_API_DEMO ?? 'http://localhost:3001/api';
const ORIGEN = process.env.URL_FRONTEND_DEMO ?? 'http://localhost:3000';

type VarianteDemo = {
  sku: string;
  nombre: string;
  colorHex?: string;
  precio: number;
  precioOferta?: number;
  stock: number;
  orden: number;
};

type ProductoDemo = {
  nombre: string;
  categoria: string;
  descripcion: string;
  destacado?: boolean;
  nuevo?: boolean;
  variantes: VarianteDemo[];
};

const CATEGORIAS = [
  { nombre: 'Mates', orden: 0, activa: true },
  { nombre: 'Termos', orden: 1, activa: true },
  { nombre: 'Vasos', orden: 2, activa: true },
  { nombre: 'Bombillas', orden: 3, activa: true },
];

const ESCALAS = [
  { nombre: 'Minorista', cantidadMinima: 1, porcentajeDescuento: 0 },
  { nombre: 'Mayorista', cantidadMinima: 100, porcentajeDescuento: 15 },
  { nombre: 'Distribuidor', cantidadMinima: 500, porcentajeDescuento: 20 },
];

const PRODUCTOS: ProductoDemo[] = [
  {
    nombre: 'Mate Imperial de Calabaza',
    categoria: 'Mates',
    descripcion: 'Calabaza seleccionada con virola de alpaca. Curado incluido.',
    destacado: true,
    variantes: [
      { sku: 'MATE-IMPERIAL-NEGRO', nombre: 'Negro', colorHex: '#1f1f1f', precio: 18000, stock: 25, orden: 0 },
      { sku: 'MATE-IMPERIAL-MARRON', nombre: 'Marrón', colorHex: '#6b4423', precio: 18000, stock: 12, orden: 1 },
    ],
  },
  {
    nombre: 'Mate Térmico de Acero',
    categoria: 'Mates',
    descripcion: 'Doble pared de acero inoxidable: mantiene la temperatura y no se calienta por fuera.',
    destacado: true,
    variantes: [
      { sku: 'MATE-TERMICO-NEGRO', nombre: 'Negro', colorHex: '#1f1f1f', precio: 12000, stock: 40, orden: 0 },
      { sku: 'MATE-TERMICO-VERDE', nombre: 'Verde', colorHex: '#5f6e45', precio: 12000, precioOferta: 10500, stock: 3, orden: 1 },
      { sku: 'MATE-TERMICO-ROJO', nombre: 'Rojo', colorHex: '#a4532f', precio: 12000, stock: 20, orden: 2 },
    ],
  },
  {
    nombre: 'Mate Camionero',
    categoria: 'Mates',
    descripcion: 'Calabaza grande, ideal para compartir. Virola ancha de acero.',
    variantes: [{ sku: 'MATE-CAMIONERO', nombre: 'Natural', precio: 22000, stock: 8, orden: 0 }],
  },
  {
    nombre: 'Termo de Acero 1 L',
    categoria: 'Termos',
    descripcion: 'Mantiene el agua caliente hasta 24 horas. Pico cebador.',
    destacado: true,
    variantes: [
      { sku: 'TERMO-1L-NEGRO', nombre: 'Negro', colorHex: '#1f1f1f', precio: 35000, stock: 15, orden: 0 },
      { sku: 'TERMO-1L-VERDE', nombre: 'Verde', colorHex: '#5f6e45', precio: 35000, stock: 6, orden: 1 },
      { sku: 'TERMO-1L-BLANCO', nombre: 'Blanco', colorHex: '#f2f2f2', precio: 35000, stock: 2, orden: 2 },
    ],
  },
  {
    nombre: 'Termo Media Manija 1,2 L',
    categoria: 'Termos',
    descripcion: 'Más capacidad y manija rebatible para llevarlo a todos lados.',
    nuevo: true,
    variantes: [{ sku: 'TERMO-MM-NEGRO', nombre: 'Negro', colorHex: '#1f1f1f', precio: 42000, stock: 10, orden: 0 }],
  },
  {
    nombre: 'Vaso Térmico 500 ml',
    categoria: 'Vasos',
    descripcion: 'Con tapa a rosca. Frío o caliente durante horas.',
    variantes: [
      { sku: 'VASO-500-NEGRO', nombre: 'Negro', colorHex: '#1f1f1f', precio: 15000, stock: 30, orden: 0 },
      { sku: 'VASO-500-ROSA', nombre: 'Rosa', colorHex: '#d98c9a', precio: 15000, precioOferta: 13500, stock: 18, orden: 1 },
      { sku: 'VASO-500-CELESTE', nombre: 'Celeste', colorHex: '#8ec5d6', precio: 15000, stock: 0, orden: 2 },
    ],
  },
  {
    nombre: 'Bombilla Pico de Loro',
    categoria: 'Bombillas',
    descripcion: 'Acero inoxidable, filtro desmontable para limpiarla fácil.',
    variantes: [{ sku: 'BOMBILLA-PICO-LORO', nombre: 'Único', precio: 6000, stock: 100, orden: 0 }],
  },
  {
    nombre: 'Bombilla de Resorte',
    categoria: 'Bombillas',
    descripcion: 'Filtro de resorte que no se tapa con la yerba.',
    nuevo: true,
    variantes: [{ sku: 'BOMBILLA-RESORTE', nombre: 'Único', precio: 4500, stock: 60, orden: 0 }],
  },
];

const CONTACTO = { whatsapp: '5491178254471', email: 'tiendaalpi@gmail.com', instagram: 'tienda_alpi' };

const BANNER = {
  visible: true,
  titulo: 'Mates térmicos, vasos y bombillas',
  subtitulo: 'Directo de fábrica. Cuanto más llevás, menos pagás por unidad.',
};

const PREGUNTAS = [
  { pregunta: '¿Hacen envíos?', respuesta: 'Sí, a todo el país. Coordinamos el envío por WhatsApp según tu zona.' },
  { pregunta: '¿Cómo puedo pagar?', respuesta: 'Aceptamos **efectivo** o **transferencia bancaria**.' },
  {
    pregunta: '¿Cómo funcionan los precios por cantidad?',
    respuesta: 'Se suman las unidades de **todos** los productos del pedido. Desde 100 unidades accedés al precio Mayorista y desde 500, al Distribuidor.',
  },
  {
    pregunta: '¿Cómo hago un pedido?',
    respuesta: 'Agregá los productos a **Mi pedido** y tocá "Enviar pedido por WhatsApp". Te confirmamos stock, envío y pago.',
  },
];

const CONDICIONES = `## Pagos

Aceptamos efectivo o transferencia bancaria. No se cobra nada en la web.

## Envíos

Hacemos envíos a todo el país. El costo y el medio se coordinan por WhatsApp.

## Precios por cantidad

- Las unidades se suman entre todos los productos del pedido.
- Los precios pueden cambiar sin previo aviso; vale el precio confirmado por WhatsApp.`;

/** Corta si la API no es local: este script es solo para desarrollo. */
function exigirApiLocal(url: string): void {
  const { hostname } = new URL(url);
  if (!['localhost', '127.0.0.1'].includes(hostname)) {
    throw new Error(`Por seguridad, este script solo carga datos en una API local (se recibió "${hostname}").`);
  }
}

/** Indica si la base ya tiene categorías, para no duplicar datos. */
async function hayDatosCargados(): Promise<boolean> {
  const respuesta = await fetch(`${URL_API}/categorias`);
  if (!respuesta.ok) throw new Error(`La API respondió ${respuesta.status} al consultar las categorías.`);
  const categorias = (await respuesta.json()) as unknown[];
  return categorias.length > 0;
}

/** Inicia sesión como administrador y devuelve las cookies para los pedidos siguientes. */
async function iniciarSesion(email: string, contrasena: string): Promise<string> {
  const respuesta = await fetch(`${URL_API}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: ORIGEN },
    body: JSON.stringify({ email, contrasena }),
  });
  if (!respuesta.ok) throw new Error(`No se pudo iniciar sesión (${respuesta.status}). Revisá el email y la contraseña.`);
  return respuesta.headers
    .getSetCookie()
    .map((cookie) => cookie.split(';')[0])
    .join('; ');
}

/** Crea la función que manda pedidos autenticados a la API y corta ante cualquier error. */
function crearCliente(cookies: string) {
  return async function enviar<T>(metodo: string, ruta: string, cuerpo: unknown): Promise<T> {
    const respuesta = await fetch(`${URL_API}${ruta}`, {
      method: metodo,
      headers: { 'Content-Type': 'application/json', Origin: ORIGEN, Cookie: cookies },
      body: JSON.stringify(cuerpo),
    });
    const texto = await respuesta.text();
    if (!respuesta.ok) throw new Error(`${metodo} ${ruta} respondió ${respuesta.status}: ${texto}`);
    return (texto ? JSON.parse(texto) : null) as T;
  };
}

/** Carga escalas, categorías, productos y contenido de demostración. */
async function cargarDatosDemo(): Promise<void> {
  exigirApiLocal(URL_API);
  const email = (process.argv[2] ?? 'matiasfauda@gmail.com').trim().toLowerCase();
  const contrasena = process.env.ADMIN_CONTRASENA ?? '';
  if (!contrasena) throw new Error('Falta ADMIN_CONTRASENA (la contraseña del panel).');

  if (await hayDatosCargados()) {
    console.log('La base ya tiene categorías: no cargo nada para no duplicar datos.');
    return;
  }

  const enviar = crearCliente(await iniciarSesion(email, contrasena));

  await enviar('PUT', '/admin/escalas', { escalas: ESCALAS });
  console.log(`✓ ${ESCALAS.length} escalas`);

  const idsCategorias = new Map<string, string>();
  for (const categoria of CATEGORIAS) {
    const creada = await enviar<{ id: string }>('POST', '/admin/categorias', categoria);
    idsCategorias.set(categoria.nombre, creada.id);
  }
  console.log(`✓ ${CATEGORIAS.length} categorías`);

  for (const { categoria, ...producto } of PRODUCTOS) {
    const categoriaId = idsCategorias.get(categoria);
    if (!categoriaId) throw new Error(`La categoría "${categoria}" no existe en los datos de demostración.`);
    await enviar('POST', '/admin/productos', { ...producto, categoriaId });
  }
  console.log(`✓ ${PRODUCTOS.length} productos`);

  await enviar('PUT', '/admin/contenido/contacto', CONTACTO);
  await enviar('PUT', '/admin/contenido/banner', BANNER);
  await enviar('PUT', '/admin/contenido/faq', { preguntas: PREGUNTAS });
  await enviar('PUT', '/admin/contenido/condiciones', { texto: CONDICIONES });
  console.log('✓ Contacto, banner, preguntas frecuentes y condiciones');
  console.log('Listo: datos de demostración cargados.');
}

cargarDatosDemo().catch((error: unknown) => {
  const detalle = error instanceof Error ? error.message : String(error);
  const sinConexion = detalle.includes('fetch failed');
  console.error(sinConexion ? `No se pudo conectar con ${URL_API}. ¿Está levantada la API (pnpm api:dev)?` : detalle);
  process.exit(1);
});
