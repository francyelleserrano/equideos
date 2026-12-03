import { Body, Controller, Delete, Get, Param, Post, Put, Query } from '@nestjs/common';
import { RacaService } from './raca.service';
import { RacaDto } from './raca.dto';
import { Raca } from '../entities/raca.entity';
import { AutocompleteParameters } from '../common/autocomplete/autocomplete.dto';

@Controller('raca')
export class RacaController {

    constructor(private readonly racaService: RacaService) {}

    @Post()
    async create(@Body() raca: RacaDto): Promise<Raca> {
        return await this.racaService.create(raca);
    }

    @Get()
    async findAll(@Query() params: AutocompleteParameters): Promise<Raca[]> {
        return await this.racaService.findAll(params);
    }

    @Put('/:id')
    async update(@Param('id') id: string, @Body() raca: RacaDto): Promise<Raca> {
        return await this.racaService.update(id, raca);
    }

    @Delete('/:id')
    async remove(@Param('id') id: string): Promise<void> {
        return await this.racaService.remove(id);
    }
}
