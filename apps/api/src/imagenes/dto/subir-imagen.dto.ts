import { IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
import { RecortarTexto } from '../../comun/transformadores';

/** Campos de texto que acompañan a la foto subida. */
export class SubirImagenDto {
  /** Id que genera el panel para la foto: si se reintenta con el mismo, no se guarda dos veces. */
  @IsOptional()
  @IsUUID('all', { message: 'El id de la foto debe ser un identificador válido.' })
  id?: string;

  @IsOptional()
  @RecortarTexto()
  @IsString({ message: 'El texto alternativo debe ser un texto.' })
  @MaxLength(160, { message: 'El texto alternativo no puede superar los 160 caracteres.' })
  textoAlternativo?: string;
}
