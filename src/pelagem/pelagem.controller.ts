import { Body, Controller, Delete, Get, Param, Post, Put, Query } from '@nestjs/common';
import { PelagemService } from './pelagem.service';
import { PelagemDto } from './pelagem.dto';
import { Pelagem } from '../entities/pelagem.entity';
import { AutocompleteParameters } from '../common/autocomplete/autocomplete.dto';

@Controller('pelagem')
export class PelagemController {

    constructor(private readonly pelagemService: PelagemService) {}

    @Post()
    async create(@Body() pelagem: PelagemDto): Promise<Pelagem> {
        return await this.pelagemService.create(pelagem);
    }

    @Get()
    async findAll(@Query() params: AutocompleteParameters): Promise<Pelagem[]> {
        return await this.pelagemService.findAll(params);
    }

    @Put('/:id')
    async update(@Param('id') id: string, @Body() pelagem: PelagemDto): Promise<Pelagem> {
        return await this.pelagemService.update(id, pelagem);
    }

    @Delete('/:id')
    async remove(@Param('id') id: string): Promise<void> {
        return await this.pelagemService.remove(id);
    }
}
