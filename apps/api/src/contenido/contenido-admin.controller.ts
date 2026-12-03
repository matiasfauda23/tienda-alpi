import { Body, Controller, Delete, HttpCode, HttpStatus, Post, Put, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Throttle } from '@nestjs/throttler';
import type { ArchivoImagen } from '../imagenes/imagen.tipos';
import { TAMANIO_MAXIMO_IMAGEN } from '../imagenes/validar-imagen';
import { Revalidar } from '../revalidacion/revalidar.decorator';
import { ContenidoSitio } from './contenido.tipos';
import { ContenidoService } from './contenido.service';
import { BannerDto } from './dto/banner.dto';
import { CondicionesDto } from './dto/condiciones.dto';
import { ContactoDto } from './dto/contacto.dto';
import { FaqDto } from './dto/faq.dto';
import { ImagenBannerService } from './imagen-banner.service';

/** Un solo archivo de hasta 10 MB (si se pasa, Nest responde 413). */
const OPCIONES_SUBIDA = { limits: { fileSize: TAMANIO_MAXIMO_IMAGEN, files: 1 } };

/** Endpoints del panel para editar el contenido del sitio (requieren sesión iniciada). */
@Revalidar('contenido')
@Controller('admin/contenido')
export class ContenidoAdminController {
  constructor(
    private readonly contenidoService: ContenidoService,
    private readonly imagenBannerService: ImagenBannerService,
  ) {}

  /** PUT /api/admin/contenido/contacto → WhatsApp, email y redes. */
  @Put('contacto')
  guardarContacto(@Body() dto: ContactoDto): Promise<ContenidoSitio> {
    return this.contenidoService.guardarContacto(dto);
  }

  /** PUT /api/admin/contenido/banner → textos del banner (conserva la foto). */
  @Put('banner')
  guardarBanner(@Body() dto: BannerDto): Promise<ContenidoSitio> {
    return this.contenidoService.guardarBanner(dto);
  }

  /** POST /api/admin/contenido/banner/imagen → sube o reemplaza la foto del banner (campo "archivo"). */
  @Post('banner/imagen')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @UseInterceptors(FileInterceptor('archivo', OPCIONES_SUBIDA))
  subirImagenBanner(@UploadedFile() archivo: ArchivoImagen | undefined): Promise<ContenidoSitio> {
    return this.imagenBannerService.subir(archivo);
  }

  /** DELETE /api/admin/contenido/banner/imagen → quita la foto del banner. */
  @Delete('banner/imagen')
  quitarImagenBanner(): Promise<ContenidoSitio> {
    return this.imagenBannerService.quitar();
  }

  /** PUT /api/admin/contenido/faq → lista completa de preguntas frecuentes. */
  @Put('faq')
  guardarFaq(@Body() dto: FaqDto): Promise<ContenidoSitio> {
    return this.contenidoService.guardarFaq(dto);
  }

  /** PUT /api/admin/contenido/condiciones → condiciones de venta en Markdown. */
  @Put('condiciones')
  guardarCondiciones(@Body() dto: CondicionesDto): Promise<ContenidoSitio> {
    return this.contenidoService.guardarCondiciones(dto);
  }
}
