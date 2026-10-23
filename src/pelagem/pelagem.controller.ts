import { Body, Controller, Get, Post } from '@nestjs/common';
import { PelagemService } from './pelagem.service';
import { PelagemDto } from './pelagem.dto';
import { Pelagem } from '../ficha/entities/pelagem.entity';

@Controller('pelagem')
export class PelagemController {

    constructor(private readonly pelagemService: PelagemService) {}

    @Post()
    async create(@Body() pelagem: PelagemDto): Promise<Pelagem> {
        return await this.pelagemService.create(pelagem);
    }

    @Get()
    async findAll(): Promise<Pelagem[]> {
        return await this.pelagemService.findAll();
    }
}
