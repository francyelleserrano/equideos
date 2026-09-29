import { Param, Get, Body, Controller, Post, Put, Delete, Query } from '@nestjs/common';
import { FichaDto } from './ficha.dto';
import type { FindAllParameters } from './ficha.dto';
import { FichaService } from './ficha.service';
import { Equideo } from './entities/equideo.entity';

@Controller('ficha')
export class FichaController {

    constructor(private readonly fichaService: FichaService) {

    }

    @Post()
    create(@Body() ficha: FichaDto){
        this.fichaService.create(ficha);
    }

    @Get('/:id')
    findById(@Param('id') id: string){
        return this.fichaService.findById(id);
    }

    @Get()
    async findAll(@Query() params: FindAllParameters) : Promise<Equideo[]> {
        return await this.fichaService.findAll(params);
    }

    @Put()
    update(@Body() ficha: FichaDto){
        this.fichaService.update(ficha);
    }

    @Delete('/:id')
    remove(@Param('id') id: string){
        return this.fichaService.remove(id);
    }
}
