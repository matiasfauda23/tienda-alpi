import Image from 'next/image';
import { IlustracionProducto } from '@/componentes/ui/ilustracion-producto';
import type { Producto } from '@/lib/api/tipos';
import { obtenerImagenesParaMostrar } from '@/lib/imagenes';

type Props = {
  producto: Producto;
  sizes: string;
  className?: string;
  prioritaria?: boolean;
};

/** Foto principal del producto; si no tiene, muestra la ilustración de su categoría. */
export function FotoProducto({ producto, sizes, className = '', prioritaria = false }: Props) {
  const [principal] = obtenerImagenesParaMostrar(producto);
  if (!principal) return <IlustracionProducto categoria={producto.categoria.slug} className={className} />;
  return (
    <div className={`relative overflow-hidden bg-superficie ${className}`}>
      <Image
        src={principal.url}
        alt={principal.textoAlternativo || producto.nombre}
        fill
        sizes={sizes}
        loading={prioritaria ? 'eager' : 'lazy'}
        fetchPriority={prioritaria ? 'high' : 'auto'}
        className="object-cover"
      />
    </div>
  );
}
