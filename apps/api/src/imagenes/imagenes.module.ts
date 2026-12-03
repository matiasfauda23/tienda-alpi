import { Module } from '@nestjs/common';
import { ProductosModule } from '../productos/productos.module';
import { AlmacenImagenesModule } from './almacen-imagenes.module';
import { ImagenesAdminController } from './imagenes-admin.controller';
import { ImagenesRepository } from './imagenes.repository';
import { ImagenesService } from './imagenes.service';

/** Fotos de productos: subida a Cloudinary, orden, foto principal y borrado. */
@Module({
  imports: [AlmacenImagenesModule, ProductosModule],
  controllers: [ImagenesAdminController],
  providers: [ImagenesService, ImagenesRepository],
})
export class ImagenesModule {}
