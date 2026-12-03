import { ArrayMaxSize, ArrayMinSize, ArrayUnique, IsArray, IsUUID } from 'class-validator';

/** El nuevo orden de las fotos de un producto: todos sus ids, del primero al último. */
export class OrdenarImagenesDto {
  @IsArray({ message: 'ids debe ser una lista.' })
  @ArrayMinSize(1, { message: 'La lista de fotos no puede estar vacía.' })
  @ArrayMaxSize(10, { message: 'Un producto no puede tener más de 10 fotos.' })
  @ArrayUnique({ message: 'La lista tiene fotos repetidas.' })
  @IsUUID('all', { each: true, message: 'Cada id debe ser un identificador válido.' })
  ids!: string[];
}
