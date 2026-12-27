'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ComponentProps } from 'react';
import { useCambiosSinGuardar } from '@/lib/admin/cambios-sin-guardar';

type Props = Omit<ComponentProps<typeof Link>, 'href' | 'onNavigate'> & { href: string };

/** Link interno del panel: si hay cambios sin guardar, pregunta antes de cambiar de página. */
export function EnlacePanel({ href, ...resto }: Props) {
  const { confirmarSalida } = useCambiosSinGuardar();
  const rutaActual = usePathname();
  return (
    <Link
      {...resto}
      href={href}
      onNavigate={(evento) => {
        if (href !== rutaActual && !confirmarSalida()) evento.preventDefault();
      }}
    />
  );
}
