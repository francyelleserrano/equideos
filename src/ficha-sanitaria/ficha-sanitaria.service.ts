import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { FichaSanitaria } from '../entities/ficha-sanitaria.entity';
import { Atendimento } from '../entities/atendimento.entity';
import { Vacinacao } from '../entities/vacinacao.entity';
import { AtendimentoDto, FichaSanitariaDto, VacinacaoDto } from './ficha-sanitaria.dto';

export interface VacinaPendente {
    id: string;
    nomeVacina: string;
    dataAplicacao: string;
    proximaDose: string;
    atrasada: boolean;
    equideo: { id: string; nome: string };
}

@Injectable()
export class FichaSanitariaService {
    constructor(
        @InjectRepository(FichaSanitaria)
        private readonly fichaSanitariaRepository: Repository<FichaSanitaria>,
        @InjectRepository(Atendimento)
        private readonly atendimentoRepository: Repository<Atendimento>,
        @InjectRepository(Vacinacao)
        private readonly vacinacaoRepository: Repository<Vacinacao>,
    ) {}

    private formatarData(data: Date): string {
        const ano = data.getFullYear();
        const mes = String(data.getMonth() + 1).padStart(2, '0');
        const dia = String(data.getDate()).padStart(2, '0');

        return `${ano}-${mes}-${dia}`;
    }

    private hoje(): string {
        return this.formatarData(new Date());
    }

    private somarDias(data: string, dias: number): string {
        const resultado = new Date(`${data}T12:00:00`);
        resultado.setDate(resultado.getDate() + dias);

        return this.formatarData(resultado);
    }

    // As datas estão no formato AAAA-MM-DD, então a comparação de texto segue a ordem do calendário
    private validarDataPassada(data: string, campo: string): void {
        if (data > this.hoje()) {
            throw new HttpException(
                `A ${campo} não pode ser no futuro`,
                HttpStatus.BAD_REQUEST
            );
        }
    }

    private validarVacinacao(vacinacao: VacinacaoDto): void {
        this.validarDataPassada(vacinacao.dataAplicacao, 'data de aplicação');

        if (vacinacao.proximaDose && vacinacao.proximaDose <= vacinacao.dataAplicacao) {
            throw new HttpException(
                'A próxima dose precisa ser depois da data de aplicação',
                HttpStatus.BAD_REQUEST
            );
        }
    }

    private async findFichaId(equideoId: string): Promise<string> {
        const ficha = await this.fichaSanitariaRepository.findOneBy({ equideoId });

        if (!ficha) {
            throw new HttpException(
                `Ficha sanitária do equídeo com id ${equideoId} não encontrada`,
                HttpStatus.NOT_FOUND
            );
        }

        return ficha.id;
    }

    async criarParaEquideo(equideoId: string): Promise<FichaSanitaria> {
        const ficha = this.fichaSanitariaRepository.create({
            id: uuidv4(),
            equideoId,
            observacoesGerais: null,
        });

        return await this.fichaSanitariaRepository.save(ficha);
    }

    async findByEquideo(equideoId: string): Promise<FichaSanitaria> {
        const ficha = await this.fichaSanitariaRepository.findOne({
            where: { equideoId },
            relations: { equideo: true, atendimentos: true, vacinacoes: true },
            order: {
                atendimentos: { dataAtendimento: 'DESC' },
                vacinacoes: { dataAplicacao: 'DESC' },
            },
        });

        if (ficha) {
            return ficha;
        }

        throw new HttpException(
            `Ficha sanitária do equídeo com id ${equideoId} não encontrada`,
            HttpStatus.NOT_FOUND
        );
    }

    async update(equideoId: string, dto: FichaSanitariaDto): Promise<FichaSanitaria> {
        const fichaId = await this.findFichaId(equideoId);

        await this.fichaSanitariaRepository.update(
            { id: fichaId },
            { observacoesGerais: dto.observacoesGerais ?? null },
        );

        return this.findByEquideo(equideoId);
    }

    async addAtendimento(equideoId: string, dto: AtendimentoDto): Promise<Atendimento> {
        this.validarDataPassada(dto.dataAtendimento, 'data do atendimento');
        const fichaSanitariaId = await this.findFichaId(equideoId);

        const atendimento = this.atendimentoRepository.create({
            id: uuidv4(),
            fichaSanitariaId,
            dataAtendimento: dto.dataAtendimento,
            veterinario: dto.veterinario,
            motivo: dto.motivo,
            diagnostico: dto.diagnostico ?? null,
            observacoes: dto.observacoes ?? null,
        });

        return await this.atendimentoRepository.save(atendimento);
    }

    async updateAtendimento(equideoId: string, atendimentoId: string, dto: AtendimentoDto): Promise<Atendimento> {
        this.validarDataPassada(dto.dataAtendimento, 'data do atendimento');
        const atendimento = await this.findAtendimento(equideoId, atendimentoId);

        return await this.atendimentoRepository.save({
            ...atendimento,
            dataAtendimento: dto.dataAtendimento,
            veterinario: dto.veterinario,
            motivo: dto.motivo,
            diagnostico: dto.diagnostico ?? null,
            observacoes: dto.observacoes ?? null,
        });
    }

    async removeAtendimento(equideoId: string, atendimentoId: string): Promise<void> {
        const atendimento = await this.findAtendimento(equideoId, atendimentoId);
        await this.atendimentoRepository.remove(atendimento);
    }

    private async findAtendimento(equideoId: string, atendimentoId: string): Promise<Atendimento> {
        const fichaSanitariaId = await this.findFichaId(equideoId);
        const atendimento = await this.atendimentoRepository.findOneBy({ id: atendimentoId, fichaSanitariaId });

        if (!atendimento) {
            throw new HttpException(
                `Atendimento com id ${atendimentoId} não encontrado para este equídeo`,
                HttpStatus.NOT_FOUND
            );
        }

        return atendimento;
    }

    async addVacinacao(equideoId: string, dto: VacinacaoDto): Promise<Vacinacao> {
        this.validarVacinacao(dto);
        const fichaSanitariaId = await this.findFichaId(equideoId);

        const vacinacao = this.vacinacaoRepository.create({
            id: uuidv4(),
            fichaSanitariaId,
            nomeVacina: dto.nomeVacina,
            dataAplicacao: dto.dataAplicacao,
            dose: dto.dose ?? null,
            lote: dto.lote ?? null,
            proximaDose: dto.proximaDose ?? null,
        });

        return await this.vacinacaoRepository.save(vacinacao);
    }

    async updateVacinacao(equideoId: string, vacinacaoId: string, dto: VacinacaoDto): Promise<Vacinacao> {
        this.validarVacinacao(dto);
        const vacinacao = await this.findVacinacao(equideoId, vacinacaoId);

        return await this.vacinacaoRepository.save({
            ...vacinacao,
            nomeVacina: dto.nomeVacina,
            dataAplicacao: dto.dataAplicacao,
            dose: dto.dose ?? null,
            lote: dto.lote ?? null,
            proximaDose: dto.proximaDose ?? null,
        });
    }

    async removeVacinacao(equideoId: string, vacinacaoId: string): Promise<void> {
        const vacinacao = await this.findVacinacao(equideoId, vacinacaoId);
        await this.vacinacaoRepository.remove(vacinacao);
    }

    private async findVacinacao(equideoId: string, vacinacaoId: string): Promise<Vacinacao> {
        const fichaSanitariaId = await this.findFichaId(equideoId);
        const vacinacao = await this.vacinacaoRepository.findOneBy({ id: vacinacaoId, fichaSanitariaId });

        if (!vacinacao) {
            throw new HttpException(
                `Vacinação com id ${vacinacaoId} não encontrada para este equídeo`,
                HttpStatus.NOT_FOUND
            );
        }

        return vacinacao;
    }

    async findVacinasPendentes(dias: number = 30): Promise<VacinaPendente[]> {
        const hoje = this.hoje();
        const limite = this.somarDias(hoje, dias);

        const vacinacoes = await this.vacinacaoRepository.find({
            relations: { fichaSanitaria: { equideo: true } },
            order: { dataAplicacao: 'DESC' },
        });

        // Vale só a aplicação mais recente de cada vacina em cada animal:
        // uma dose antiga que já foi reforçada não está mais pendente
        const maisRecentes = new Map<string, Vacinacao>();
        for (const vacinacao of vacinacoes) {
            const chave = `${vacinacao.fichaSanitariaId}:${vacinacao.nomeVacina.toLowerCase()}`;
            if (!maisRecentes.has(chave)) {
                maisRecentes.set(chave, vacinacao);
            }
        }

        const pendentes: VacinaPendente[] = [];
        for (const vacinacao of maisRecentes.values()) {
            if (vacinacao.proximaDose && vacinacao.proximaDose <= limite) {
                pendentes.push({
                    id: vacinacao.id,
                    nomeVacina: vacinacao.nomeVacina,
                    dataAplicacao: vacinacao.dataAplicacao,
                    proximaDose: vacinacao.proximaDose,
                    atrasada: vacinacao.proximaDose < hoje,
                    equideo: {
                        id: vacinacao.fichaSanitaria.equideo.id,
                        nome: vacinacao.fichaSanitaria.equideo.nome,
                    },
                });
            }
        }

        return pendentes.sort((a, b) => a.proximaDose.localeCompare(b.proximaDose));
    }
}
