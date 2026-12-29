'use client';

import { useState, type ChangeEvent } from 'react';
import type { ContenidoSitio, ImagenBanner } from '@/lib/api/tipos';
import { armarUrlImagen } from '@/lib/imagenes';
import { pedirAdmin } from '@/lib/admin/cliente-admin';
import { useAccionAdmin } from '@/lib/admin/datos';
import { prepararFoto, validarFoto } from '@/lib/admin/fotos-admin';
import { AvisoError, ESTILOS_ADMIN } from '../comunes';

const RUTA = '/admin/contenido/banner/imagen';

type Props = { imagen: ImagenBanner | null | undefined; alGuardar: (contenido: ContenidoSitio) => void };

/** Foto del banner: se sube, reemplaza o quita al instante (aparte de los textos). */
export function FotoBanner({ imagen, alGuardar }: Props) {
  const { ejecutar, enCurso, error } = useAccionAdmin();
  const [aviso, setAviso] = useState<string | null>(null);
  const [preparando, setPreparando] = useState(false);
  const [claveInput, setClaveInput] = useState(0);
  const ocupado = enCurso || preparando;

  /** Valida, achica y sube la foto elegida; la API reemplaza la anterior. */
  async function alElegirFoto(evento: ChangeEvent<HTMLInputElement>) {
    const archivo = evento.target.files?.[0];
    setClaveInput((actual) => actual + 1);
    if (!archivo) return;
    const problema = validarFoto(archivo);
    setAviso(problema);
    if (problema) return;
    setPreparando(true);
    const preparada = await prepararFoto(archivo);
    setPreparando(false);
    if (!preparada.lista) {
      setAviso(preparada.motivo);
      return;
    }
    const formulario = new FormData();
    formulario.append('archivo', preparada.archivo);
    const resultado = await ejecutar(() => pedirAdmin<ContenidoSitio>(RUTA, { metodo: 'POST', cuerpo: formulario }));
    if (resultado.ok) alGuardar(resultado.valor);
  }

  /** Pide confirmación y quita la foto. */
  async function quitar() {
    if (!window.confirm('¿Quitar la foto del banner? En el inicio vuelven a verse las ilustraciones.')) return;
    const resultado = await ejecutar(() => pedirAdmin<ContenidoSitio>(RUTA, { metodo: 'DELETE' }));
    if (resultado.ok) alGuardar(resultado.valor);
  }

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-borde bg-fondo p-4">
      <p className="text-sm font-semibold text-texto">Foto del inicio</p>
      {imagen ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={armarUrlImagen(imagen.url, { ancho: 640 })}
          alt="Foto actual del banner"
          className="max-h-56 w-full rounded-lg object-cover"
        />
      ) : (
        <p className="text-sm text-texto-suave">Sin foto: en el inicio se ven las ilustraciones de los productos.</p>
      )}
      <div className="flex flex-wrap items-center gap-4">
        <label className={`cursor-pointer ${ESTILOS_ADMIN.botonSecundario} ${ocupado ? 'opacity-50' : ''}`}>
          {ocupado ? 'Guardando…' : imagen ? 'Cambiar foto' : '+ Subir foto'}
          <input
            key={claveInput}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif,image/heic,image/heif,.heic,.heif"
            disabled={ocupado}
            onChange={alElegirFoto}
            className="sr-only"
          />
        </label>
        {imagen && (
          <button type="button" onClick={quitar} disabled={ocupado} className={`ml-auto ${ESTILOS_ADMIN.botonPeligro}`}>
            Quitar foto
          </button>
        )}
      </div>
      <p className="text-xs text-texto-suave">
        Mejor una foto horizontal, con buena luz. Se guarda al instante y se ve aunque el banner esté oculto.
      </p>
      <AvisoError mensaje={aviso ?? error} />
    </div>
  );
}
