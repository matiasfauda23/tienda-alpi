import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { TokensService } from './tokens.service';

const ADMINISTRADOR = { id: '77777777-7777-4777-8777-777777777777', email: 'marce@tiendaalpi.com.ar' };
const SECRETOS = { JWT_SECRETO_ACCESO: 'secreto-de-acceso-para-tests', JWT_SECRETO_REFRESH: 'secreto-de-refresh-para-tests' };

describe('TokensService', () => {
  const jwt = new JwtService({});
  const servicio = new TokensService(jwt, new ConfigService(SECRETOS));

  it('el refresh token lleva el id de su sesión', async () => {
    const { refresh } = await servicio.generarPar(ADMINISTRADOR, 'id-de-sesion');

    await expect(servicio.verificarRefresh(refresh)).resolves.toEqual({ ...ADMINISTRADOR, sesionId: 'id-de-sesion' });
  });

  it('rechaza un refresh token anterior a las sesiones por dispositivo (sin id de sesión)', async () => {
    const viejo = await jwt.signAsync(
      { sub: ADMINISTRADOR.id, email: ADMINISTRADOR.email },
      { secret: SECRETOS.JWT_SECRETO_REFRESH, expiresIn: 60 },
    );

    await expect(servicio.verificarRefresh(viejo)).rejects.toThrow(UnauthorizedException);
  });

  it('un token de acceso no sirve como refresh', async () => {
    const { acceso } = await servicio.generarPar(ADMINISTRADOR, 'id-de-sesion');

    await expect(servicio.verificarAcceso(acceso)).resolves.toEqual(ADMINISTRADOR);
    await expect(servicio.verificarRefresh(acceso)).rejects.toThrow(UnauthorizedException);
  });
});
