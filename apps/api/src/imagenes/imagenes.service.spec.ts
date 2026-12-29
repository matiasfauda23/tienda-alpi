import { BadRequestException, ConflictException, Logger, NotFoundException } from '@nestjs/common';
import type { ProductosService } from '../productos/productos.service';
import type { AlmacenImagenes } from './almacen-imagenes';
import type { ImagenesRepository } from './imagenes.repository';
import { ImagenesService, MAXIMO_IMAGENES_POR_PRODUCTO } from './imagenes.service';

const ID_PRODUCTO = '22222222-2222-4222-8222-222222222222';
const ID_IMAGEN = '44444444-4444-4444-8444-444444444444';
const GUARDADA = { id: ID_IMAGEN, productoId: ID_PRODUCTO, publicId: 'tienda-alpi/primera', esPrincipal: true };
const FOTO = { buffer: Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]), size: 12, originalname: 'a.jpg', mimetype: 'image/jpeg' };
const PRODUCTO = { id: ID_PRODUCTO };

/** Arma el servicio con repositorio, productos y almacén simulados. */
function crearServicio() {
  const repositorio = {
    contar: jest.fn().mockResolvedValue(0),
    buscar: jest.fn(),
    listarIds: jest.fn(),
    crear: jest.fn(),
    actualizarTexto: jest.fn(),
    marcarPrincipal: jest.fn(),
    reordenar: jest.fn(),
    eliminar: jest.fn(),
    marcarPrimeraComoPrincipal: jest.fn(),
  };
  const productos = { obtenerParaAdmin: jest.fn().mockResolvedValue(PRODUCTO) };
  const almacen = {
    subir: jest.fn().mockResolvedValue({ url: 'https://res.cloudinary.com/x.jpg', publicId: 'tienda-alpi/x' }),
    eliminar: jest.fn().mockResolvedValue(undefined),
  };
  const servicio = new ImagenesService(
    repositorio as unknown as ImagenesRepository,
    productos as unknown as ProductosService,
    almacen as AlmacenImagenes,
  );
  return { servicio, repositorio, productos, almacen };
}

describe('ImagenesService', () => {
  beforeAll(() => {
    jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
  });

  describe('agregar', () => {
    it('sube la primera foto como principal', async () => {
      const { servicio, repositorio, almacen } = crearServicio();
      await servicio.agregar(ID_PRODUCTO, FOTO, { textoAlternativo: 'Mate negro' });

      expect(almacen.subir).toHaveBeenCalledWith(FOTO.buffer, `tienda-alpi/productos/${ID_PRODUCTO}`);
      expect(repositorio.crear).toHaveBeenCalledWith(
        expect.objectContaining({ productoId: ID_PRODUCTO, orden: 0, esPrincipal: true, textoAlternativo: 'Mate negro' }),
      );
    });

    it('no sube nada si el archivo no es una imagen o se llegó al máximo', async () => {
      const { servicio, repositorio, almacen } = crearServicio();
      await expect(servicio.agregar(ID_PRODUCTO, { ...FOTO, buffer: Buffer.from('no soy una foto') })).rejects.toThrow(
        BadRequestException,
      );
      repositorio.contar.mockResolvedValue(MAXIMO_IMAGENES_POR_PRODUCTO);
      await expect(servicio.agregar(ID_PRODUCTO, FOTO)).rejects.toThrow('hasta 10 fotos');
      expect(almacen.subir).not.toHaveBeenCalled();
    });

    it('si la base falla, borra la foto de Cloudinary', async () => {
      const { servicio, repositorio, almacen } = crearServicio();
      repositorio.crear.mockRejectedValue(new Error('base caída'));
      await expect(servicio.agregar(ID_PRODUCTO, FOTO)).rejects.toThrow('base caída');
      expect(almacen.eliminar).toHaveBeenCalledWith('tienda-alpi/x');
    });
  });

  describe('agregar con el id que genera el panel', () => {
    it('guarda la foto con ese id', async () => {
      const { servicio, repositorio } = crearServicio();
      await servicio.agregar(ID_PRODUCTO, FOTO, { id: ID_IMAGEN });
      expect(repositorio.crear).toHaveBeenCalledWith(expect.objectContaining({ id: ID_IMAGEN }));
    });

    it('si ya se había guardado, devuelve el producto sin subir otra, aunque esté en el máximo', async () => {
      const { servicio, repositorio, almacen } = crearServicio();
      repositorio.buscar.mockResolvedValue(GUARDADA);
      repositorio.contar.mockResolvedValue(MAXIMO_IMAGENES_POR_PRODUCTO);
      await expect(servicio.agregar(ID_PRODUCTO, FOTO, { id: ID_IMAGEN })).resolves.toBe(PRODUCTO);
      expect(almacen.subir).not.toHaveBeenCalled();
      expect(repositorio.crear).not.toHaveBeenCalled();
    });

    it('si dos intentos llegan a la vez, queda una y se borra la copia de Cloudinary', async () => {
      const { servicio, repositorio, almacen } = crearServicio();
      repositorio.buscar.mockResolvedValueOnce(null).mockResolvedValueOnce(GUARDADA);
      repositorio.crear.mockRejectedValue(new Error('id repetido'));
      await expect(servicio.agregar(ID_PRODUCTO, FOTO, { id: ID_IMAGEN })).resolves.toBe(PRODUCTO);
      expect(almacen.eliminar).toHaveBeenCalledTimes(1);
      expect(almacen.eliminar).toHaveBeenCalledWith('tienda-alpi/x');
    });

    it('rechaza un id que ya es de una foto de otro producto', async () => {
      const { servicio, repositorio, almacen } = crearServicio();
      repositorio.buscar.mockResolvedValue({ ...GUARDADA, productoId: 'otro' });
      await expect(servicio.agregar(ID_PRODUCTO, FOTO, { id: ID_IMAGEN })).rejects.toThrow(ConflictException);
      expect(almacen.subir).not.toHaveBeenCalled();
    });
  });

  describe('fotos de otro producto', () => {
    it('no deja editar ni borrar una foto que no es del producto', async () => {
      const { servicio, repositorio, almacen } = crearServicio();
      repositorio.buscar.mockResolvedValue({ id: ID_IMAGEN, productoId: 'otro', publicId: 'p', esPrincipal: false });
      await expect(servicio.actualizar(ID_PRODUCTO, ID_IMAGEN, { esPrincipal: true })).rejects.toThrow(NotFoundException);
      await expect(servicio.eliminar(ID_PRODUCTO, ID_IMAGEN)).rejects.toThrow(NotFoundException);
      expect(repositorio.eliminar).not.toHaveBeenCalled();
      expect(almacen.eliminar).not.toHaveBeenCalled();
    });
  });

  describe('eliminar', () => {
    it('si era la principal, marca otra; y un error de Cloudinary no hace fallar el borrado', async () => {
      const { servicio, repositorio, almacen } = crearServicio();
      repositorio.buscar.mockResolvedValue({ id: ID_IMAGEN, productoId: ID_PRODUCTO, publicId: 'p', esPrincipal: true });
      almacen.eliminar.mockRejectedValue(new Error('Cloudinary caído'));

      await expect(servicio.eliminar(ID_PRODUCTO, ID_IMAGEN)).resolves.toBe(PRODUCTO);
      expect(repositorio.eliminar).toHaveBeenCalledWith(ID_IMAGEN);
      expect(repositorio.marcarPrimeraComoPrincipal).toHaveBeenCalledWith(ID_PRODUCTO);
    });
  });

  describe('ordenar', () => {
    it('acepta solo la lista exacta de fotos del producto', async () => {
      const { servicio, repositorio } = crearServicio();
      repositorio.listarIds.mockResolvedValue(['a', 'b']);
      await expect(servicio.ordenar(ID_PRODUCTO, ['a'])).rejects.toThrow('no coincide');
      await expect(servicio.ordenar(ID_PRODUCTO, ['a', 'x'])).rejects.toThrow('no coincide');
      await servicio.ordenar(ID_PRODUCTO, ['b', 'a']);
      expect(repositorio.reordenar).toHaveBeenCalledWith(['b', 'a']);
    });
  });
});
