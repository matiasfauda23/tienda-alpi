import { BadRequestException, Logger } from '@nestjs/common';
import type { AlmacenImagenes } from '../imagenes/almacen-imagenes';
import type { ContenidoService } from './contenido.service';
import { ImagenBannerService } from './imagen-banner.service';

const FOTO = { buffer: Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]), size: 12, originalname: 'a.jpg', mimetype: 'image/jpeg' };
const CONTENIDO = { banner: {} };
const ANTERIOR = { url: 'https://res.cloudinary.com/x/vieja.jpg', publicId: 'tienda-alpi/banner/vieja' };

/** Arma el servicio con el contenido y el almacén simulados. */
function crearServicio(anterior: typeof ANTERIOR | null = ANTERIOR) {
  const contenido = { reemplazarImagenBanner: jest.fn().mockResolvedValue({ contenido: CONTENIDO, anterior }) };
  const almacen = {
    subir: jest.fn().mockResolvedValue({ url: 'https://res.cloudinary.com/x/nueva.jpg', publicId: 'tienda-alpi/banner/nueva' }),
    eliminar: jest.fn().mockResolvedValue(undefined),
  };
  const servicio = new ImagenBannerService(contenido as unknown as ContenidoService, almacen as AlmacenImagenes);
  return { servicio, contenido, almacen };
}

describe('ImagenBannerService', () => {
  beforeAll(() => {
    jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
  });

  it('sube la nueva, la guarda y recién después borra la anterior', async () => {
    const { servicio, contenido, almacen } = crearServicio();
    await expect(servicio.subir(FOTO)).resolves.toBe(CONTENIDO);
    expect(almacen.subir).toHaveBeenCalledWith(FOTO.buffer, 'tienda-alpi/banner');
    expect(contenido.reemplazarImagenBanner).toHaveBeenCalledWith(expect.objectContaining({ publicId: 'tienda-alpi/banner/nueva' }));
    expect(almacen.eliminar).toHaveBeenCalledWith('tienda-alpi/banner/vieja');
  });

  it('no sube nada si el archivo no es una foto', async () => {
    const { servicio, almacen } = crearServicio();
    await expect(servicio.subir({ ...FOTO, buffer: Buffer.from('no soy una foto') })).rejects.toThrow(BadRequestException);
    expect(almacen.subir).not.toHaveBeenCalled();
  });

  it('si la base falla, borra la foto recién subida y conserva la anterior', async () => {
    const { servicio, contenido, almacen } = crearServicio();
    contenido.reemplazarImagenBanner.mockRejectedValue(new Error('base caída'));
    await expect(servicio.subir(FOTO)).rejects.toThrow('base caída');
    expect(almacen.eliminar).toHaveBeenCalledWith('tienda-alpi/banner/nueva');
    expect(almacen.eliminar).not.toHaveBeenCalledWith('tienda-alpi/banner/vieja');
  });

  it('al quitar, guarda null y borra la anterior; sin anterior, no borra nada', async () => {
    const conFoto = crearServicio();
    await conFoto.servicio.quitar();
    expect(conFoto.contenido.reemplazarImagenBanner).toHaveBeenCalledWith(null);
    expect(conFoto.almacen.eliminar).toHaveBeenCalledWith('tienda-alpi/banner/vieja');

    const sinFoto = crearServicio(null);
    await sinFoto.servicio.quitar();
    expect(sinFoto.almacen.eliminar).not.toHaveBeenCalled();
  });
});
