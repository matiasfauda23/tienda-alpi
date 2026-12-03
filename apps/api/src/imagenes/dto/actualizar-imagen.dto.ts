import { Equals, IsOptional } from 'class-validator';
import { SubirImagenDto } from './subir-imagen.dto';

/** Cambios de una imagen: su texto alternativo o marcarla como principal. */
export class ActualizarImagenDto extends SubirImagenDto {
  // Solo se puede marcar como principal; para "desmarcarla" se elige otra
  @IsOptional()
  @Equals(true, { message: 'Para cambiar la foto principal, marcá otra como principal.' })
  esPrincipal?: true;
}
