import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { ErrorDePreciosFilter } from './comun/filtros/error-de-precios.filter';

const MAXIMO_PROXIES = 3;

/** Arranca la API con seguridad básica, validación global, prefijo /api y apagado ordenado. */
async function iniciarAplicacion(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const configuracion = app.get(ConfigService);

  // Detrás de un proxy (como el de Render), la IP real del visitante llega en X-Forwarded-For
  app.set('trust proxy', leerNumeroDeProxies(configuracion));

  configurarSeguridad(app, configuracion);

  // Traduce los errores del paquete de precios a respuestas 400
  app.useGlobalFilters(new ErrorDePreciosFilter());

  app.setGlobalPrefix('api');
  app.enableShutdownHooks();

  await app.listen(configuracion.get<number>('PORT', 3001));
}

/** Lee cuántos proxies hay delante de la API (0 en desarrollo); un valor inválido cuenta como 0. */
function leerNumeroDeProxies(configuracion: ConfigService): number {
  const valor = Number(configuracion.get<string>('NUMERO_PROXIES') ?? 0);
  return Number.isInteger(valor) && valor >= 0 && valor <= MAXIMO_PROXIES ? valor : 0;
}

/** Aplica cabeceras de seguridad, lectura de cookies, CORS restringido y validación de los datos de entrada. */
function configurarSeguridad(app: NestExpressApplication, configuracion: ConfigService): void {
  // Cabeceras HTTP que protegen contra ataques comunes del navegador
  app.use(helmet());

  // Lee las cookies de cada petición (ahí viajan los tokens de sesión)
  app.use(cookieParser());

  // Solo el frontend puede llamar a la API desde un navegador, y puede mandar cookies
  app.enableCors({
    origin: configuracion.get<string>('URL_FRONTEND', 'http://localhost:3000'),
    credentials: true,
  });

  // Valida cada petición con los DTOs: descarta campos de más y convierte los datos al tipo del DTO
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
  );
}

void iniciarAplicacion();
