/** Lado máximo de una foto: es el mismo límite que aplica la API, así que no se pierde calidad. */
export const LADO_MAXIMO = 2000;
/** Hasta este peso una foto sube rápido aun con mala señal: no hace falta tocarla. */
export const PESO_LIVIANO = 2 * 1024 * 1024;
const CALIDAD_JPEG = 0.85;

type Medidas = { ancho: number; alto: number };
type DatosFoto = Medidas & { nombre: string; peso: number };

/** Indica si la foto es HEIC, el formato del iPhone (por el nombre: no todos los navegadores informan el tipo). */
export function esHeic(nombre: string): boolean {
  return /\.hei[cf]$/i.test(nombre);
}

/** Reduce las medidas para que el lado más largo no pase del máximo, sin deformar ni agrandar. */
export function calcularMedidas({ ancho, alto }: Medidas): Medidas {
  const escala = Math.min(1, LADO_MAXIMO / Math.max(ancho, alto));
  return { ancho: Math.round(ancho * escala), alto: Math.round(alto * escala) };
}

/**
 * Decide si hay que pasar la foto a JPEG: cuando es muy grande, muy pesada o HEIC.
 * El resto sube como está, y así un PNG liviano conserva su transparencia.
 */
export function hayQueConvertir({ ancho, alto, nombre, peso }: DatosFoto): boolean {
  return Math.max(ancho, alto) > LADO_MAXIMO || peso > PESO_LIVIANO || esHeic(nombre);
}

/** Abre la foto con el navegador, ya girada como se sacó; falla si el navegador no entiende el formato. */
async function abrirFoto(archivo: File): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(archivo);
  try {
    const imagen = new Image();
    imagen.src = url;
    await imagen.decode();
    return imagen;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Dibuja la foto con las medidas nuevas, sobre blanco porque el JPEG no tiene transparencia. */
function dibujarFoto(imagen: HTMLImageElement, { ancho, alto }: Medidas): HTMLCanvasElement {
  const lienzo = document.createElement('canvas');
  lienzo.width = ancho;
  lienzo.height = alto;
  const pincel = lienzo.getContext('2d');
  if (!pincel) throw new Error('El navegador no permite dibujar la foto.');
  pincel.fillStyle = '#ffffff';
  pincel.fillRect(0, 0, ancho, alto);
  pincel.imageSmoothingQuality = 'high';
  pincel.drawImage(imagen, 0, 0, ancho, alto);
  return lienzo;
}

/** Convierte el dibujo en un archivo JPEG con el nombre de la foto original. */
async function crearJpeg(lienzo: HTMLCanvasElement, nombre: string): Promise<File> {
  const contenido = await new Promise<Blob | null>((resolver) => lienzo.toBlob(resolver, 'image/jpeg', CALIDAD_JPEG));
  if (!contenido) throw new Error('El navegador no pudo guardar la foto.');
  return new File([contenido], nombre.replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' });
}

/** Achica la foto antes de subirla si hace falta. Si el navegador no puede abrirla, devuelve la original. */
export async function achicarFoto(archivo: File): Promise<File> {
  try {
    const imagen = await abrirFoto(archivo);
    const medidas = { ancho: imagen.naturalWidth, alto: imagen.naturalHeight };
    if (!hayQueConvertir({ ...medidas, nombre: archivo.name, peso: archivo.size })) return archivo;
    const achicada = await crearJpeg(dibujarFoto(imagen, calcularMedidas(medidas)), archivo.name);
    return achicada.size < archivo.size || esHeic(archivo.name) ? achicada : archivo;
  } catch {
    return archivo;
  }
}
