import { Body, Controller, Delete, Get, Param, Post, Put } from '@nestjs/common';
import { ReproducaoService } from './reproducao.service';
import { ReproducaoDto } from './reproducao.dto';
import { Reproducao } from '../entities/reproducao.entity';

@Controller('reproducao')
export class ReproducaoController {

    constructor(private readonly reproducaoService: ReproducaoService) {}

    @Get('/em-andamento')
    async findEmAndamento(): Promise<Reproducao[]> {
        return await this.reproducaoService.findEmAndamento();
    }

    @Get('/:equideoId')
    async findByEquideo(@Param('equideoId') equideoId: string): Promise<Reproducao[]> {
        return await this.reproducaoService.findByEquideo(equideoId);
    }

    @Post('/:equideoId')
    async create(
        @Param('equideoId') equideoId: string,
        @Body() reproducao: ReproducaoDto
    ): Promise<Reproducao> {
        return await this.reproducaoService.create(equideoId, reproducao);
    }

    @Put('/:equideoId/:reproducaoId')
    async update(
        @Param('equideoId') equideoId: string,
        @Param('reproducaoId') reproducaoId: string,
        @Body() reproducao: ReproducaoDto
    ): Promise<Reproducao> {
        return await this.reproducaoService.update(equideoId, reproducaoId, reproducao);
    }

    @Delete('/:equideoId/:reproducaoId')
    async remove(
        @Param('equideoId') equideoId: string,
        @Param('reproducaoId') reproducaoId: string
    ): Promise<void> {
        return await this.reproducaoService.remove(equideoId, reproducaoId);
    }
}
