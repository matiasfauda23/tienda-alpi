import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AlmacenCloudinary } from './almacen-cloudinary';
import { ALMACEN_IMAGENES } from './almacen-imagenes';

/** Comparte el almacenamiento de imágenes (Cloudinary) con los módulos que suben fotos. */
@Module({
  imports: [ConfigModule],
  providers: [{ provide: ALMACEN_IMAGENES, useClass: AlmacenCloudinary }],
  exports: [ALMACEN_IMAGENES],
})
export class AlmacenImagenesModule {}
