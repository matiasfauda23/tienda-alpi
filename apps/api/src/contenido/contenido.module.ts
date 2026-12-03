import { Module } from '@nestjs/common';
import { AlmacenImagenesModule } from '../imagenes/almacen-imagenes.module';
import { ContenidoAdminController } from './contenido-admin.controller';
import { ContenidoController } from './contenido.controller';
import { ContenidoRepository } from './contenido.repository';
import { ContenidoService } from './contenido.service';
import { ImagenBannerService } from './imagen-banner.service';

/** Agrupa todo lo del contenido editable del sitio, incluida la foto del banner. */
@Module({
  imports: [AlmacenImagenesModule],
  controllers: [ContenidoController, ContenidoAdminController],
  providers: [ContenidoService, ContenidoRepository, ImagenBannerService],
})
export class ContenidoModule {}
