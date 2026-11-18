import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Reproducao, SituacaoReproducao } from '../entities/reproducao.entity';
import { Equideo } from '../entities/equideo.entity';
import { ReproducaoDto } from './reproducao.dto';

@Injectable()
export class ReproducaoService {
    constructor(
        @InjectRepository(Reproducao)
        private readonly reproducaoRepository: Repository<Reproducao>,
        @InjectRepository(Equideo)
        private readonly equideoRepository: Repository<Equideo>,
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

    // Calcula a data prevista do parto considerando aproximadamente 340 dias após a cobertura.
    private calcularDataPrevistaParto(dataCobertura: string): string {
        const data = new Date(`${dataCobertura}T12:00:00`);
        data.setDate(data.getDate() + 340);

        return this.formatarData(data);
    }

    // As datas estão no formato AAAA-MM-DD, então a comparação de texto segue a ordem do calendário
    private validarDataPassada(data: string | null | undefined, campo: string): void {
        if (data && data > this.hoje()) {
            throw new HttpException(
                `A ${campo} não pode ser no futuro`,
                HttpStatus.BAD_REQUEST
            );
        }
    }

    private validarOrdem(anterior: string | null | undefined, posterior: string | null | undefined, mensagem: string): void {
        if (anterior && posterior && posterior < anterior) {
            throw new HttpException(mensagem, HttpStatus.BAD_REQUEST);
        }
    }

    private validarDatas(dto: ReproducaoDto): void {
        this.validarDataPassada(dto.dataCobertura, 'data da cobertura');
        this.validarDataPassada(dto.dataConfirmacaoPrenhez, 'data de confirmação da prenhez');
        this.validarDataPassada(dto.dataParto, 'data do parto');

        this.validarOrdem(dto.dataCobertura, dto.dataConfirmacaoPrenhez, 'A confirmação da prenhez não pode ser antes da cobertura');
        this.validarOrdem(dto.dataCobertura, dto.dataParto, 'O parto não pode ser antes da cobertura');
        this.validarOrdem(dto.dataConfirmacaoPrenhez, dto.dataParto, 'O parto não pode ser antes da confirmação da prenhez');
    }

    private async findEquideo(equideoId: string): Promise<Equideo> {
        const equideo = await this.equideoRepository.findOneBy({ id: equideoId });

        if (!equideo) {
            throw new HttpException(
                `Equídeo com id ${equideoId} não encontrado`,
                HttpStatus.NOT_FOUND
            );
        }

        return equideo;
    }

    private async validarEgua(equideoId: string): Promise<void> {
        const egua = await this.findEquideo(equideoId);

        if (egua.sexo.toUpperCase() !== 'F') {
            throw new HttpException(
                'A reprodução precisa ser de uma fêmea',
                HttpStatus.BAD_REQUEST
            );
        }
    }

    private async validarReprodutor(reprodutorId: string, equideoId: string): Promise<void> {
        if (reprodutorId === equideoId) {
            throw new HttpException(
                'O reprodutor não pode ser a própria égua',
                HttpStatus.BAD_REQUEST
            );
        }

        const reprodutor = await this.equideoRepository.findOneBy({ id: reprodutorId });

        if (!reprodutor) {
            throw new HttpException(
                `Reprodutor com id ${reprodutorId} não encontrado`,
                HttpStatus.BAD_REQUEST
            );
        }

        if (reprodutor.sexo.toUpperCase() !== 'M') {
            throw new HttpException(
                'O reprodutor precisa ser um macho',
                HttpStatus.BAD_REQUEST
            );
        }
    }

    // Com o parto registrado, a reprodução está concluída
    private definirSituacao(dto: ReproducaoDto): SituacaoReproducao {
        if (dto.dataParto) {
            return SituacaoReproducao.CONCLUIDA;
        }

        const situacao = dto.situacao ?? SituacaoReproducao.EM_ANDAMENTO;

        if (situacao === SituacaoReproducao.CONCLUIDA) {
            throw new HttpException(
                'Para concluir a reprodução, informe a data do parto',
                HttpStatus.BAD_REQUEST
            );
        }

        return situacao;
    }

    private async validarUnicaEmAndamento(equideoId: string, reproducaoId?: string): Promise<void> {
        const emAndamento = await this.reproducaoRepository.findOneBy({
            equideoId,
            situacao: SituacaoReproducao.EM_ANDAMENTO,
        });

        if (emAndamento && emAndamento.id !== reproducaoId) {
            throw new HttpException(
                'Esta égua já tem uma reprodução em andamento',
                HttpStatus.CONFLICT
            );
        }
    }

    private async montarReproducao(equideoId: string, dto: ReproducaoDto, reproducaoId?: string) {
        await this.validarEgua(equideoId);
        this.validarDatas(dto);

        // Quando o reprodutor tem resumo cadastrado, o nome não é gravado: ele é lido da relação nas respostas
        let nomeReprodutor = dto.nomeReprodutor ?? null;
        if (dto.reprodutorId) {
            await this.validarReprodutor(dto.reprodutorId, equideoId);
            nomeReprodutor = null;
        }

        const situacao = this.definirSituacao(dto);
        if (situacao === SituacaoReproducao.EM_ANDAMENTO) {
            await this.validarUnicaEmAndamento(equideoId, reproducaoId);
        }

        let dataPrevistaParto = dto.dataPrevistaParto ?? null;
        if (!dataPrevistaParto && dto.dataCobertura) {
            dataPrevistaParto = this.calcularDataPrevistaParto(dto.dataCobertura);
        }

        return {
            equideoId,
            reprodutorId: dto.reprodutorId ?? null,
            nomeReprodutor,
            tipoCobertura: dto.tipoCobertura,
            dataCobertura: dto.dataCobertura ?? null,
            dataConfirmacaoPrenhez: dto.dataConfirmacaoPrenhez ?? null,
            dataPrevistaParto,
            dataParto: dto.dataParto ?? null,
            situacao,
        };
    }

    private async findReproducao(equideoId: string, reproducaoId: string): Promise<Reproducao> {
        const reproducao = await this.reproducaoRepository.findOneBy({ id: reproducaoId, equideoId });

        if (!reproducao) {
            throw new HttpException(
                `Reprodução com id ${reproducaoId} não encontrada para este equídeo`,
                HttpStatus.NOT_FOUND
            );
        }

        return reproducao;
    }

    // Com o cavalo cadastrado, o nome exibido é sempre o atual do resumo dele
    private comNomeReprodutor(reproducao: Reproducao): Reproducao {
        if (reproducao.reprodutor) {
            reproducao.nomeReprodutor = reproducao.reprodutor.nome;
        }

        return reproducao;
    }

    private async findCompleta(reproducaoId: string): Promise<Reproducao> {
        const reproducao = await this.reproducaoRepository.findOneOrFail({
            where: { id: reproducaoId },
            relations: { reprodutor: true },
        });

        return this.comNomeReprodutor(reproducao);
    }

    async findByEquideo(equideoId: string): Promise<Reproducao[]> {
        await this.findEquideo(equideoId);

        const reproducoes = await this.reproducaoRepository.find({
            where: { equideoId },
            relations: { reprodutor: true },
            order: { dataCobertura: 'DESC' },
        });

        return reproducoes.map((r) => this.comNomeReprodutor(r));
    }

    async findEmAndamento(): Promise<Reproducao[]> {
        const reproducoes = await this.reproducaoRepository.find({
            where: { situacao: SituacaoReproducao.EM_ANDAMENTO },
            relations: { equideo: true, reprodutor: true },
        });

        // Partos mais próximos primeiro; as reproduções sem previsão ficam no fim
        return reproducoes.map((r) => this.comNomeReprodutor(r)).sort((a, b) => {
            if (!a.dataPrevistaParto) {
                return 1;
            }
            if (!b.dataPrevistaParto) {
                return -1;
            }
            return a.dataPrevistaParto.localeCompare(b.dataPrevistaParto);
        });
    }

    async create(equideoId: string, dto: ReproducaoDto): Promise<Reproducao> {
        const dados = await this.montarReproducao(equideoId, dto);

        const reproducao = this.reproducaoRepository.create({
            id: uuidv4(),
            ...dados,
        });

        await this.reproducaoRepository.save(reproducao);
        return await this.findCompleta(reproducao.id);
    }

    async update(equideoId: string, reproducaoId: string, dto: ReproducaoDto): Promise<Reproducao> {
        await this.findReproducao(equideoId, reproducaoId);
        const dados = await this.montarReproducao(equideoId, dto, reproducaoId);

        await this.reproducaoRepository.save({
            id: reproducaoId,
            ...dados,
        });
        return await this.findCompleta(reproducaoId);
    }

    async remove(equideoId: string, reproducaoId: string): Promise<void> {
        const reproducao = await this.findReproducao(equideoId, reproducaoId);
        await this.reproducaoRepository.remove(reproducao);
    }
}
