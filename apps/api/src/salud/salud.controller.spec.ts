import type { INestApplication } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { TokensService } from '../auth/tokens.service';
import { PrismaService } from '../base-de-datos/prisma.service';
import { SaludController } from './salud.controller';
import { SaludService } from './salud.service';

describe('SaludController (HTTP, sin sesión iniciada)', () => {
  const consultar = jest.fn();
  let app: INestApplication<App>;

  // Usa el guard de sesión real: si una ruta deja de ser pública, los tests reciben un 401
  beforeAll(async () => {
    const modulo = await Test.createTestingModule({
      controllers: [SaludController],
      providers: [
        SaludService,
        { provide: PrismaService, useValue: { $queryRaw: consultar } },
        { provide: TokensService, useValue: {} },
        { provide: APP_GUARD, useClass: JwtAuthGuard },
      ],
    }).compile();

    app = modulo.createNestApplication();
    app.setGlobalPrefix('api');
    await app.init();
  });

  beforeEach(() => consultar.mockReset());

  afterAll(() => app.close());

  it('GET /api/salud responde 200 sin consultar la base', async () => {
    const respuesta = await request(app.getHttpServer()).get('/api/salud');

    expect(respuesta.status).toBe(200);
    expect(respuesta.body).toEqual({ estado: 'ok' });
    expect(consultar).not.toHaveBeenCalled();
  });

  it('GET /api/salud/base responde 200 cuando la base está disponible', async () => {
    consultar.mockResolvedValue([{ resultado: 1 }]);
    const respuesta = await request(app.getHttpServer()).get('/api/salud/base');

    expect(respuesta.status).toBe(200);
    expect(respuesta.body).toEqual({ estado: 'ok', baseDeDatos: 'ok', fecha: expect.any(String) });
    expect(consultar).toHaveBeenCalledTimes(1);
  });

  it('GET /api/salud/base responde 503 cuando la base no está disponible', async () => {
    consultar.mockRejectedValue(new Error('sin conexión'));
    const respuesta = await request(app.getHttpServer()).get('/api/salud/base');

    expect(respuesta.status).toBe(503);
    expect(respuesta.body).toEqual({ estado: 'error', baseDeDatos: 'error', fecha: expect.any(String) });
  });
});
