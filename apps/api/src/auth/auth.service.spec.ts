import { UnauthorizedException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { hashearContrasena } from '../comun/seguridad/contrasenas';
import { hashearToken } from '../comun/seguridad/hash';
import { AdministradoresRepository } from './administradores.repository';
import { MAXIMO_SESIONES_ACTIVAS } from './auth.constantes';
import { AuthService } from './auth.service';
import type { DatosDeRotacion, NuevaSesion } from './auth.tipos';
import { SesionesRepository } from './sesiones.repository';
import { TokensService } from './tokens.service';

const ID_ADMIN = '77777777-7777-4777-8777-777777777777';
const EMAIL = 'marce@tiendaalpi.com.ar';
const CONTRASENA = 'una-contrasena-segura';

type SesionEnMemoria = NuevaSesion & { hashRefreshAnterior: string | null; usos: number };

/** Repositorio de sesiones en memoria, con el mismo comportamiento que el real. */
class SesionesEnMemoria {
  readonly sesiones = new Map<string, SesionEnMemoria>();
  private usos = 0;

  /** Guarda una sesión nueva. */
  crear(sesion: NuevaSesion): Promise<void> {
    this.sesiones.set(sesion.id, { ...sesion, hashRefreshAnterior: null, usos: ++this.usos });
    return Promise.resolve();
  }

  /** Busca una sesión con los datos de su administrador. */
  buscar(id: string) {
    const sesion = this.sesiones.get(id);
    return Promise.resolve(sesion ? { ...sesion, administrador: { id: ID_ADMIN, email: EMAIL } } : null);
  }

  /** Cambia los hashes solo si el vigente sigue siendo el que se leyó. */
  rotar(id: string, hashLeido: string, datos: DatosDeRotacion): Promise<boolean> {
    const sesion = this.sesiones.get(id);
    if (sesion?.hashRefresh !== hashLeido) return Promise.resolve(false);
    this.sesiones.set(id, { ...sesion, ...datos, usos: ++this.usos });
    return Promise.resolve(true);
  }

  /** Borra una sesión. */
  eliminar(id: string): Promise<void> {
    this.sesiones.delete(id);
    return Promise.resolve();
  }

  /** Borra las vencidas y las que superan el máximo, empezando por las que llevan más tiempo sin uso. */
  limpiar(_administradorId: string, maximo: number, ahora: Date): Promise<void> {
    const vigentes = [...this.sesiones.values()]
      .filter((sesion) => sesion.venceEn > ahora)
      .sort((a, b) => b.usos - a.usos)
      .slice(0, maximo);
    this.sesiones.clear();
    vigentes.forEach((sesion) => this.sesiones.set(sesion.id, sesion));
    return Promise.resolve();
  }
}

describe('AuthService', () => {
  let servicio: AuthService;
  let sesiones: SesionesEnMemoria;
  let hashContrasena: string;
  let administradores: { buscarPorEmail: jest.Mock; registrarIngreso: jest.Mock };

  // Hashea la contraseña de prueba una sola vez (Argon2 es lento a propósito)
  beforeAll(async () => {
    hashContrasena = await hashearContrasena(CONTRASENA);
  });

  beforeEach(async () => {
    sesiones = new SesionesEnMemoria();
    administradores = {
      buscarPorEmail: jest.fn().mockResolvedValue({ id: ID_ADMIN, email: EMAIL, hashContrasena }),
      registrarIngreso: jest.fn(),
    };

    // Los tokens simulados tienen la forma "idSesion|número": así cada uno es distinto y se sabe de qué sesión es
    let numero = 0;
    const tokens = {
      generarPar: jest.fn((_administrador: unknown, sesionId: string) =>
        Promise.resolve({ acceso: 'acceso', refresh: `${sesionId}|${++numero}` }),
      ),
      verificarRefresh: jest.fn((token: string) =>
        token.includes('|')
          ? Promise.resolve({ id: ID_ADMIN, email: EMAIL, sesionId: token.split('|')[0] })
          : Promise.reject(new UnauthorizedException()),
      ),
    };

    const modulo = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: AdministradoresRepository, useValue: administradores },
        { provide: SesionesRepository, useValue: sesiones },
        { provide: TokensService, useValue: tokens },
      ],
    }).compile();

    servicio = modulo.get(AuthService);
  });

  /** Inicia sesión en un dispositivo nuevo y devuelve su refresh token. */
  async function ingresar(): Promise<string> {
    return (await servicio.iniciarSesion(EMAIL, CONTRASENA)).tokens.refresh;
  }

  /** Renueva la sesión y devuelve el refresh token nuevo. */
  async function renovar(refresh: string): Promise<string> {
    return (await servicio.refrescarSesion(refresh)).tokens.refresh;
  }

  describe('iniciarSesion', () => {
    it('con la contraseña correcta abre sesión y guarda solo el hash del refresh', async () => {
      const resultado = await servicio.iniciarSesion(EMAIL, CONTRASENA);

      expect(resultado.administrador).toEqual({ id: ID_ADMIN, email: EMAIL });
      expect([...sesiones.sesiones.values()].map((sesion) => sesion.hashRefresh)).toEqual([
        hashearToken(resultado.tokens.refresh),
      ]);
      expect(administradores.registrarIngreso).toHaveBeenCalledWith(ID_ADMIN);
    });

    it('con la contraseña incorrecta responde 401 con el mensaje genérico', async () => {
      await expect(servicio.iniciarSesion(EMAIL, 'otra-contrasena')).rejects.toThrow(
        'Email o contraseña incorrectos.',
      );
      expect(sesiones.sesiones.size).toBe(0);
    });

    it('con un email que no existe responde exactamente el mismo mensaje', async () => {
      administradores.buscarPorEmail.mockResolvedValue(null);

      await expect(servicio.iniciarSesion('nadie@ejemplo.com', CONTRASENA)).rejects.toThrow(
        'Email o contraseña incorrectos.',
      );
    });

    it('al superar el límite cierra la sesión que lleva más tiempo sin uso', async () => {
      const primera = await ingresar();
      const segunda = await ingresar();
      for (let i = 2; i < MAXIMO_SESIONES_ACTIVAS; i++) await ingresar();
      const primeraRenovada = await renovar(primera);

      await ingresar();

      expect(sesiones.sesiones.size).toBe(MAXIMO_SESIONES_ACTIVAS);
      await expect(renovar(segunda)).rejects.toThrow(UnauthorizedException);
      await expect(renovar(primeraRenovada)).resolves.toBeDefined();
    });

    it('si el mismo navegador ya tenía una sesión, la reemplaza en lugar de acumularla', async () => {
      const anterior = await ingresar();
      await servicio.iniciarSesion(EMAIL, CONTRASENA, anterior);

      expect(sesiones.sesiones.size).toBe(1);
      await expect(renovar(anterior)).rejects.toThrow(UnauthorizedException);
    });

    it('una cookie vieja que ya no sirve no impide ingresar', async () => {
      await expect(servicio.iniciarSesion(EMAIL, CONTRASENA, 'cookie-vieja')).resolves.toBeDefined();
    });
  });

  describe('refrescarSesion', () => {
    it('cambia un refresh vigente por uno nuevo (rotación)', async () => {
      const inicial = await ingresar();
      const nuevo = await renovar(inicial);

      expect(nuevo).not.toBe(inicial);
      expect([...sesiones.sesiones.values()][0]).toMatchObject({
        hashRefresh: hashearToken(nuevo),
        hashRefreshAnterior: hashearToken(inicial),
      });
    });

    it('dos dispositivos renuevan sus sesiones sin cerrarse entre sí', async () => {
      const compu = await ingresar();
      const celular = await ingresar();

      const compuRenovada = await renovar(await renovar(compu));
      const celularRenovado = await renovar(await renovar(celular));

      await expect(renovar(compuRenovada)).resolves.toBeDefined();
      await expect(renovar(celularRenovado)).resolves.toBeDefined();
    });

    it('acepta el token anterior si la respuesta con el nuevo se perdió, todas las veces que haga falta', async () => {
      const inicial = await ingresar();
      await renovar(inicial);
      await renovar(inicial);

      const recibido = await renovar(inicial);
      await expect(renovar(recibido)).resolves.toBeDefined();
    });

    it('deja de aceptar el token anterior cuando el nuevo ya se usó, y cierra solo esa sesión', async () => {
      const otroDispositivo = await ingresar();
      const inicial = await ingresar();
      const ultimo = await renovar(await renovar(inicial));

      await expect(renovar(inicial)).rejects.toThrow('La sesión no es válida. Iniciá sesión de nuevo.');
      await expect(renovar(ultimo)).rejects.toThrow(UnauthorizedException);
      await expect(renovar(otroDispositivo)).resolves.toBeDefined();
    });

    it('si alguien usó una copia del token, el siguiente uso del otro cierra la sesión', async () => {
      const inicial = await ingresar();
      const deMarce = await renovar(inicial);
      const delLadron = await renovar(inicial);

      await expect(renovar(deMarce)).rejects.toThrow(UnauthorizedException);
      await expect(renovar(delLadron)).rejects.toThrow(UnauthorizedException);
    });

    it('dos renovaciones simultáneas con el mismo token no cierran la sesión', async () => {
      const inicial = await ingresar();

      await expect(Promise.all([renovar(inicial), renovar(inicial)])).resolves.toHaveLength(2);
      expect(sesiones.sesiones.size).toBe(1);
    });

    it('una sesión vencida responde 401', async () => {
      const refresh = await ingresar();
      [...sesiones.sesiones.values()][0].venceEn = new Date(Date.now() - 1000);

      await expect(renovar(refresh)).rejects.toThrow(UnauthorizedException);
    });

    it('sin cookie de refresh responde 401', async () => {
      await expect(servicio.refrescarSesion(undefined)).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('cerrarSesion', () => {
    it('cierra solo la sesión de ese dispositivo', async () => {
      const compu = await ingresar();
      const celular = await ingresar();

      await servicio.cerrarSesion(celular);

      await expect(renovar(celular)).rejects.toThrow(UnauthorizedException);
      await expect(renovar(compu)).resolves.toBeDefined();
    });

    it('sin cookie o con un token que ya no sirve, no hace nada', async () => {
      await ingresar();
      await servicio.cerrarSesion(undefined);
      await servicio.cerrarSesion('token-vencido');

      expect(sesiones.sesiones.size).toBe(1);
    });

    it('si la base falla, avisa en lugar de simular que cerró la sesión', async () => {
      const refresh = await ingresar();
      sesiones.eliminar = () => Promise.reject(new Error('sin conexión'));

      await expect(servicio.cerrarSesion(refresh)).rejects.toThrow('sin conexión');
    });
  });
});
