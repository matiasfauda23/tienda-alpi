// Forma de los datos que devuelve la API (deben coincidir con los tipos del backend).

export type Contacto = {
  whatsapp: string;
  email: string;
  instagram: string;
  tiktok: string;
};

export type ImagenBanner = { url: string; publicId: string };

export type Banner = {
  visible: boolean;
  titulo: string;
  subtitulo: string;
  // Opcional: el contenido que quedó en caché de antes de la foto no lo trae
  imagen?: ImagenBanner | null;
};

export type PreguntaFrecuente = {
  pregunta: string;
  respuesta: string;
};

export type ContenidoSitio = {
  contacto: Contacto;
  banner: Banner;
  faq: { preguntas: PreguntaFrecuente[] };
  condiciones: { texto: string };
};

export type Categoria = {
  id: string;
  nombre: string;
  slug: string;
  orden: number;
  activa: boolean;
};

export type Variante = {
  id: string;
  sku: string;
  nombre: string;
  colorHex: string | null;
  precio: number;
  precioOferta: number | null;
  stock: number;
  orden: number;
  preciosFijos: { escalaId: string; precioUnitario: number }[];
};

export type ImagenProducto = {
  id: string;
  url: string;
  textoAlternativo: string;
  orden: number;
  esPrincipal: boolean;
};

export type Producto = {
  id: string;
  nombre: string;
  slug: string;
  descripcion: string;
  destacado: boolean;
  nuevo: boolean;
  activo: boolean;
  precioDesde: number;
  categoria: { id: string; nombre: string; slug: string; activa: boolean };
  variantes: Variante[];
  // Opcional: los datos que quedaron en caché de antes de las fotos no lo traen
  imagenes?: ImagenProducto[];
};

export type PaginaDeResultados<T> = {
  items: T[];
  total: number;
  pagina: number;
  porPagina: number;
  totalPaginas: number;
};

export type EscalaResumida = {
  id: string;
  nombre: string;
  cantidadMinima: number;
  porcentajeDescuento: number;
};

export type ItemPedidoCalculado = {
  varianteId: string;
  sku: string;
  producto: string;
  productoSlug: string;
  variante: string;
  colorHex: string | null;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
  stockDisponible: number;
  superaStock: boolean;
};

export type PedidoCalculado = {
  items: ItemPedidoCalculado[];
  totalUnidades: number;
  escalaAplicada: EscalaResumida | null;
  siguienteEscala: EscalaResumida | null;
  unidadesParaSiguienteEscala: number;
  totalPrecioLista: number;
  total: number;
  ahorro: number;
};

export type Condiciones = ContenidoSitio['condiciones'];
