import { Body, Controller, Delete, Get, Param, Post, Put, Query } from '@nestjs/common';
import { FichaSanitariaService, VacinaPendente } from './ficha-sanitaria.service';
import { AtendimentoDto, FichaSanitariaDto, VacinacaoDto, VacinasPendentesParameters } from './ficha-sanitaria.dto';
import { FichaSanitaria } from '../entities/ficha-sanitaria.entity';
import { Atendimento } from '../entities/atendimento.entity';
import { Vacinacao } from '../entities/vacinacao.entity';

@Controller('ficha-sanitaria')
export class FichaSanitariaController {

    constructor(private readonly fichaSanitariaService: FichaSanitariaService) {}

    @Get('/vacinacoes/pendentes')
    async findVacinasPendentes(@Query() params: VacinasPendentesParameters): Promise<VacinaPendente[]> {
        return await this.fichaSanitariaService.findVacinasPendentes(params.dias);
    }

    @Get('/:equideoId')
    async findByEquideo(@Param('equideoId') equideoId: string): Promise<FichaSanitaria> {
        return await this.fichaSanitariaService.findByEquideo(equideoId);
    }

    @Put('/:equideoId')
    async update(
        @Param('equideoId') equideoId: string,
        @Body() ficha: FichaSanitariaDto
    ): Promise<FichaSanitaria> {
        return await this.fichaSanitariaService.update(equideoId, ficha);
    }

    @Post('/:equideoId/atendimentos')
    async addAtendimento(
        @Param('equideoId') equideoId: string,
        @Body() atendimento: AtendimentoDto
    ): Promise<Atendimento> {
        return await this.fichaSanitariaService.addAtendimento(equideoId, atendimento);
    }

    @Put('/:equideoId/atendimentos/:atendimentoId')
    async updateAtendimento(
        @Param('equideoId') equideoId: string,
        @Param('atendimentoId') atendimentoId: string,
        @Body() atendimento: AtendimentoDto
    ): Promise<Atendimento> {
        return await this.fichaSanitariaService.updateAtendimento(equideoId, atendimentoId, atendimento);
    }

    @Delete('/:equideoId/atendimentos/:atendimentoId')
    async removeAtendimento(
        @Param('equideoId') equideoId: string,
        @Param('atendimentoId') atendimentoId: string
    ): Promise<void> {
        return await this.fichaSanitariaService.removeAtendimento(equideoId, atendimentoId);
    }

    @Post('/:equideoId/vacinacoes')
    async addVacinacao(
        @Param('equideoId') equideoId: string,
        @Body() vacinacao: VacinacaoDto
    ): Promise<Vacinacao> {
        return await this.fichaSanitariaService.addVacinacao(equideoId, vacinacao);
    }

    @Put('/:equideoId/vacinacoes/:vacinacaoId')
    async updateVacinacao(
        @Param('equideoId') equideoId: string,
        @Param('vacinacaoId') vacinacaoId: string,
        @Body() vacinacao: VacinacaoDto
    ): Promise<Vacinacao> {
        return await this.fichaSanitariaService.updateVacinacao(equideoId, vacinacaoId, vacinacao);
    }

    @Delete('/:equideoId/vacinacoes/:vacinacaoId')
    async removeVacinacao(
        @Param('equideoId') equideoId: string,
        @Param('vacinacaoId') vacinacaoId: string
    ): Promise<void> {
        return await this.fichaSanitariaService.removeVacinacao(equideoId, vacinacaoId);
    }
}
