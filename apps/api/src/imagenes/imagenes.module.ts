import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ProductosModule } from '../productos/productos.module';
import { AlmacenCloudinary } from './almacen-cloudinary';
import { ALMACEN_IMAGENES } from './almacen-imagenes';
import { ImagenesAdminController } from './imagenes-admin.controller';
import { ImagenesRepository } from './imagenes.repository';
import { ImagenesService } from './imagenes.service';

/** Fotos de productos: subida a Cloudinary, orden, foto principal y borrado. */
@Module({
  imports: [ConfigModule, ProductosModule],
  controllers: [ImagenesAdminController],
  providers: [ImagenesService, ImagenesRepository, { provide: ALMACEN_IMAGENES, useClass: AlmacenCloudinary }],
})
export class ImagenesModule {}
