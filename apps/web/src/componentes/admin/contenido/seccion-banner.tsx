'use client';

import type { Banner, ContenidoSitio } from '@/lib/api/tipos';
import { pedirAdmin } from '@/lib/admin/cliente-admin';
import { validarBanner } from '@/lib/admin/contenido-admin';
import { useAccionAdmin } from '@/lib/admin/datos';
import { useEdicion } from '@/lib/admin/edicion';
import { hayErrores } from '@/lib/admin/formulario-producto';
import { AvisoBorrador } from '../aviso-borrador';
import { ESTILOS_ADMIN } from '../comunes';
import { Campo } from '../producto/campo';
import { FotoBanner } from './foto-banner';
import { PieSeccion } from './pie-seccion';

type TextosBanner = Pick<Banner, 'visible' | 'titulo' | 'subtitulo'>;
type Props = { banner: Banner; alGuardar: (contenido: ContenidoSitio) => void };

/** Separa los textos del banner (se editan con el botón Guardar) de su foto (se guarda aparte). */
function extraerTextos(banner: Banner): TextosBanner {
  return { visible: banner.visible, titulo: banner.titulo, subtitulo: banner.subtitulo };
}

/** Banner del inicio: textos con vista previa, y la foto que se guarda al instante. */
export function SeccionBanner({ banner, alGuardar }: Props) {
  const edicion = useEdicion(extraerTextos(banner), { formulario: 'banner' });
  const { ejecutar, enCurso, error } = useAccionAdmin();
  const { borrador } = edicion;
  const errores = validarBanner(borrador);
  const visibles = edicion.mostrarErrores ? errores : {};

  /** Valida y guarda los textos (la API conserva la foto). */
  async function guardar() {
    edicion.intentarGuardar();
    if (hayErrores(errores)) return;
    const cuerpo = { visible: borrador.visible, titulo: borrador.titulo.trim(), subtitulo: borrador.subtitulo.trim() };
    const resultado = await ejecutar(() =>
      pedirAdmin<ContenidoSitio>('/admin/contenido/banner', { metodo: 'PUT', cuerpo }),
    );
    if (resultado.ok) {
      alGuardar(resultado.valor);
      edicion.confirmarGuardado(extraerTextos(resultado.valor.banner));
    }
  }

  if (edicion.hayPregunta) return <AvisoBorrador borrador={edicion} />;

  return (
    <>
      <AvisoBorrador borrador={edicion} />
      <div className="grid gap-4">
        <label className="flex min-h-11 items-center gap-3 text-sm text-texto">
          <input
            type="checkbox"
            checked={borrador.visible}
            onChange={(evento) => edicion.cambiar({ ...borrador, visible: evento.target.checked })}
            className={ESTILOS_ADMIN.casilla}
          />
          Usar estos textos en el inicio (si no, se usan los textos por defecto)
        </label>
        <Campo etiqueta={`Título (${borrador.titulo.length}/80)`} error={visibles.titulo}>
          <input
            value={borrador.titulo}
            maxLength={80}
            onChange={(evento) => edicion.cambiar({ ...borrador, titulo: evento.target.value })}
            aria-invalid={Boolean(visibles.titulo)}
            className={ESTILOS_ADMIN.campo}
          />
        </Campo>
        <Campo etiqueta={`Subtítulo (${borrador.subtitulo.length}/160, opcional)`} error={visibles.subtitulo}>
          <input
            value={borrador.subtitulo}
            maxLength={160}
            onChange={(evento) => edicion.cambiar({ ...borrador, subtitulo: evento.target.value })}
            className={ESTILOS_ADMIN.campo}
          />
        </Campo>
        <div className={`rounded-2xl bg-acento-suave p-6 ${borrador.visible ? '' : 'opacity-50'}`} aria-hidden="true">
          <p className="mb-1 text-xs uppercase tracking-wide text-acento-tinta">Vista previa del texto</p>
          <p className="font-titulos text-2xl text-texto">{borrador.titulo || 'Título del banner'}</p>
          {borrador.subtitulo && <p className="mt-1 text-texto-suave">{borrador.subtitulo}</p>}
        </div>
      </div>
      <PieSeccion
        hayCambios={edicion.hayCambios}
        enCurso={enCurso}
        guardado={edicion.guardado}
        error={error}
        alGuardar={guardar}
      />
      <div className="mt-6">
        <FotoBanner imagen={banner.imagen} alGuardar={alGuardar} />
      </div>
    </>
  );
}
