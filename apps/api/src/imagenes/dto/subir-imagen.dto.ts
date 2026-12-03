import { IsOptional, IsString, MaxLength } from 'class-validator';
import { RecortarTexto } from '../../comun/transformadores';

/** Campos de texto que acompañan a la foto subida. */
export class SubirImagenDto {
  @IsOptional()
  @RecortarTexto()
  @IsString({ message: 'El texto alternativo debe ser un texto.' })
  @MaxLength(160, { message: 'El texto alternativo no puede superar los 160 caracteres.' })
  textoAlternativo?: string;
}
