import { Publico } from '../auth/decoradores/publico.decorator';
import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import type { EstadoApi, EstadoSalud } from './salud.service';
import { SaludService } from './salud.service';

/** Expone los chequeos de salud: GET /api/salud (liviano) y GET /api/salud/base (consulta la base). */
@Publico()
@Controller('salud')
export class SaludController {
  constructor(private readonly saludService: SaludService) {}

  /** Informa que la API está viva; la usa el ping externo, así que no debe consultar la base. */
  @Get()
  obtenerEstado(): EstadoApi {
    return this.saludService.obtenerEstado();
  }

  /** Informa si la base de datos está disponible: responde 200 si funciona o 503 si no. */
  @Get('base')
  async obtenerEstadoDeLaBase(): Promise<EstadoSalud> {
    const salud = await this.saludService.obtenerEstadoDeLaBase();
    if (salud.estado === 'error') {
      throw new ServiceUnavailableException(salud);
    }
    return salud;
  }
}
