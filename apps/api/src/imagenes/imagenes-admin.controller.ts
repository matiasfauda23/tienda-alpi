import {
  Body,
  Controller,
  Delete,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Throttle } from '@nestjs/throttler';
import type { ProductoDetalle } from '../productos/producto.tipos';
import { Revalidar } from '../revalidacion/revalidar.decorator';
import { ActualizarImagenDto } from './dto/actualizar-imagen.dto';
import { OrdenarImagenesDto } from './dto/ordenar-imagenes.dto';
import { SubirImagenDto } from './dto/subir-imagen.dto';
import type { ArchivoImagen } from './imagen.tipos';
import { ImagenesService } from './imagenes.service';
import { TAMANIO_MAXIMO_IMAGEN } from './validar-imagen';

/** Un solo archivo de hasta 10 MB (si se pasa, Nest responde 413). */
const OPCIONES_SUBIDA = { limits: { fileSize: TAMANIO_MAXIMO_IMAGEN, files: 1 } };

/** Endpoints del panel para las fotos de un producto (protegidos por el guard global de JWT). */
@Revalidar('productos')
@Controller('admin/productos/:productoId/imagenes')
export class ImagenesAdminController {
  constructor(private readonly imagenesService: ImagenesService) {}

  /** POST /api/admin/productos/:productoId/imagenes → sube una foto (campo "archivo"). Con un "id" ya guardado no la repite. */
  @Post()
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @UseInterceptors(FileInterceptor('archivo', OPCIONES_SUBIDA))
  subir(
    @Param('productoId', ParseUUIDPipe) productoId: string,
    @UploadedFile() archivo: ArchivoImagen | undefined,
    @Body() dto: SubirImagenDto,
  ): Promise<ProductoDetalle> {
    return this.imagenesService.agregar(productoId, archivo, dto);
  }

  /** PUT /api/admin/productos/:productoId/imagenes/orden → reordena todas las fotos. */
  @Put('orden')
  ordenar(
    @Param('productoId', ParseUUIDPipe) productoId: string,
    @Body() dto: OrdenarImagenesDto,
  ): Promise<ProductoDetalle> {
    return this.imagenesService.ordenar(productoId, dto.ids);
  }

  /** PATCH /api/admin/productos/:productoId/imagenes/:imagenId → texto alternativo o foto principal. */
  @Patch(':imagenId')
  actualizar(
    @Param('productoId', ParseUUIDPipe) productoId: string,
    @Param('imagenId', ParseUUIDPipe) imagenId: string,
    @Body() dto: ActualizarImagenDto,
  ): Promise<ProductoDetalle> {
    return this.imagenesService.actualizar(productoId, imagenId, dto);
  }

  /** DELETE /api/admin/productos/:productoId/imagenes/:imagenId → borra la foto. */
  @Delete(':imagenId')
  @HttpCode(HttpStatus.OK)
  eliminar(
    @Param('productoId', ParseUUIDPipe) productoId: string,
    @Param('imagenId', ParseUUIDPipe) imagenId: string,
  ): Promise<ProductoDetalle> {
    return this.imagenesService.eliminar(productoId, imagenId);
  }
}
