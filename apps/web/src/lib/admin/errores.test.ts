import { describe, expect, it } from 'vitest';
import { ErrorDeApiAdmin, ErrorDeConexion } from './cliente-admin';
import { describirError, describirErrorDeAccion } from './errores';

describe('describirError', () => {
  it('muestra los mensajes de validación de la API tal cual', () => {
    expect(describirError(new ErrorDeApiAdmin(400, 'El SKU ya existe.'))).toBe('El SKU ya existe.');
  });

  it('traduce los errores que NestJS genera en inglés', () => {
    expect(describirError(new ErrorDeApiAdmin(413, 'File too large'))).toContain('demasiado grande');
    expect(describirError(new ErrorDeApiAdmin(429, 'ThrottlerException'))).toContain('Demasiados pedidos');
    expect(describirError(new ErrorDeApiAdmin(500, 'Internal server error'))).toContain('error en el servidor');
  });

  it('muestra el motivo de un servicio no disponible', () => {
    expect(describirError(new ErrorDeApiAdmin(503, 'La subida de fotos no está configurada.'))).toBe(
      'La subida de fotos no está configurada.',
    );
  });

  it('tiene un mensaje para errores de red', () => {
    expect(describirError(new TypeError('Failed to fetch'))).toContain('No se pudo conectar');
  });
});

describe('describirErrorDeAccion', () => {
  it('sin conexión, aclara que lo escrito no se perdió', () => {
    expect(describirErrorDeAccion(new ErrorDeConexion())).toBe(
      'No pudimos conectarnos. Lo que escribiste sigue acá. Probá de nuevo cuando tengas señal.',
    );
  });

  it('los demás errores se describen igual que al cargar', () => {
    expect(describirErrorDeAccion(new ErrorDeApiAdmin(400, 'El SKU ya existe.'))).toBe('El SKU ya existe.');
  });
});
