import type { Request } from 'express';

/** El administrador que inició sesión, tal como lo conoce la API. */
export interface AdministradorAutenticado {
  id: string;
  email: string;
}

/** Datos que viajan dentro de un token JWT ("sub" es el id del administrador). */
export interface PayloadToken {
  sub: string;
  email: string;
}

/** Datos del refresh token: además del administrador, lleva el id de su sesión ("sid"). */
export interface PayloadRefresh extends PayloadToken {
  sid: string;
}

/** Lo que identifica a un refresh token válido: de quién es y de qué sesión. */
export interface DatosDeRefresh extends AdministradorAutenticado {
  sesionId: string;
}

/** Datos para guardar una sesión nueva (un dispositivo). */
export interface NuevaSesion {
  id: string;
  administradorId: string;
  hashRefresh: string;
  venceEn: Date;
}

/** Lo que cambia en una sesión cada vez que se renueva. */
export interface DatosDeRotacion {
  hashRefresh: string;
  hashRefreshAnterior: string;
  venceEn: Date;
}

/** Los dos tokens de una sesión. */
export interface ParDeTokens {
  acceso: string;
  refresh: string;
}

/** Resultado de iniciar o renovar una sesión. */
export interface ResultadoSesion {
  administrador: AdministradorAutenticado;
  tokens: ParDeTokens;
}

/** Una petición HTTP a la que el guard ya le agregó el administrador autenticado. */
export interface PeticionAutenticada extends Request {
  administrador?: AdministradorAutenticado;
}
