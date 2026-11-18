import { Body, Controller, Get, Post, Query } from '@nestjs/common';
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
}
