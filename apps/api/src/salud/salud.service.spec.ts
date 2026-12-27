import { Test } from '@nestjs/testing';
import { PrismaService } from '../base-de-datos/prisma.service';
import { SaludService } from './salud.service';

/** Crea el servicio con un PrismaService simulado que responde bien o falla, según se indique. */
async function crearServicio(baseFalla: boolean) {
  const consultar = jest.fn(() =>
    baseFalla ? Promise.reject(new Error('sin conexión')) : Promise.resolve([{ resultado: 1 }]),
  );

  const modulo = await Test.createTestingModule({
    providers: [SaludService, { provide: PrismaService, useValue: { $queryRaw: consultar } }],
  }).compile();

  return { servicio: modulo.get(SaludService), consultar };
}

describe('SaludService', () => {
  it('informa que la API está viva sin consultar la base de datos', async () => {
    const { servicio, consultar } = await crearServicio(true);

    expect(servicio.obtenerEstado()).toEqual({ estado: 'ok' });
    expect(consultar).not.toHaveBeenCalled();
  });

  it('informa ok cuando la base de datos responde', async () => {
    const { servicio, consultar } = await crearServicio(false);
    const estado = await servicio.obtenerEstadoDeLaBase();

    expect(estado).toEqual({ estado: 'ok', baseDeDatos: 'ok', fecha: expect.any(String) });
    expect(consultar).toHaveBeenCalledTimes(1);
  });

  it('informa error cuando la base de datos no responde', async () => {
    const { servicio } = await crearServicio(true);
    const estado = await servicio.obtenerEstadoDeLaBase();

    expect(estado).toEqual({ estado: 'error', baseDeDatos: 'error', fecha: expect.any(String) });
  });
});
