import { Body, Controller, Delete, Get, Param, Post, Put, Query } from '@nestjs/common';
import { CaracteristicaService } from './caracteristica.service';
import { CaracteristicaDto, CaracteristicaParameters } from './caracteristica.dto';
import { Caracteristica } from '../entities/caracteristica.entity';

@Controller('caracteristica')
export class CaracteristicaController {

    constructor(private readonly caracteristicaService: CaracteristicaService) {}

    @Get('/:equideoId')
    async findByEquideo(
        @Param('equideoId') equideoId: string,
        @Query() params: CaracteristicaParameters
    ): Promise<Caracteristica[]> {
        return await this.caracteristicaService.findByEquideo(equideoId, params.vista);
    }

    // Chamado a cada "ok" depois de posicionar um símbolo no desenho - salvar
    @Post('/:equideoId')
    async create(
        @Param('equideoId') equideoId: string,
        @Body() caracteristica: CaracteristicaDto
    ): Promise<Caracteristica> {
        return await this.caracteristicaService.create(equideoId, caracteristica);
    }

    // Chamado no "ok" depois de mover um símbolo já salvo - atualizar
    @Put('/:equideoId/:caracteristicaId')
    async update(
        @Param('equideoId') equideoId: string,
        @Param('caracteristicaId') caracteristicaId: string,
        @Body() caracteristica: CaracteristicaDto
    ): Promise<Caracteristica> {
        return await this.caracteristicaService.update(equideoId, caracteristicaId, caracteristica);
    }

    @Delete('/:equideoId/:caracteristicaId')
    async remove(
        @Param('equideoId') equideoId: string,
        @Param('caracteristicaId') caracteristicaId: string
    ): Promise<void> {
        return await this.caracteristicaService.remove(equideoId, caracteristicaId);
    }
}
