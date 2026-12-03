import { armarUrlImagen } from './imagenes';

type ParametrosCargador = { src: string; width: number; quality?: number };

/** Le pide a Cloudinary cada foto en el ancho exacto que necesita la pantalla (Next arma el srcset). */
export default function cargadorImagenes({ src, width }: ParametrosCargador): string {
  return armarUrlImagen(src, { ancho: width });
}
