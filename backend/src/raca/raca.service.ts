import { ConflictException, Injectable, Logger, NotFoundException, OnApplicationBootstrap } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Not, Repository } from 'typeorm';
import { Raca } from '../entities/raca.entity';
import { Equideo } from '../entities/equideo.entity';
import { RacaDto } from './raca.dto';
import { AutocompleteParameters } from '../common/autocomplete/autocomplete.dto';
import { normalizar, sugerir } from '../common/autocomplete/autocomplete';

@Injectable()
export class RacaService implements OnApplicationBootstrap {
    private readonly logger = new Logger(RacaService.name);

    constructor(
        @InjectRepository(Raca)
        private readonly racaRepository: Repository<Raca>,
        @InjectRepository(Equideo)
        private readonly equideoRepository: Repository<Equideo>,
    ) {}

    async onApplicationBootstrap() {
        await this.migrarRacasEmTexto();
    }

    // Cada texto vira uma raça cadastrada (ignorando maiúsculas e acentos) e o equídeo passa a apontar para ela.
    async migrarRacasEmTexto(): Promise<void> {
        const pendentes = await this.equideoRepository.find({
            select: { id: true, racaTexto: true },
            where: { racaId: IsNull(), racaTexto: Not(IsNull()) },
        });

        if (pendentes.length === 0) {
            return;
        }

        const porNome = new Map<string, Raca>();
        for (const raca of await this.racaRepository.find()) {
            porNome.set(normalizar(raca.nome), raca);
        }

        for (const equideo of pendentes) {
            const nome = (equideo.racaTexto ?? '').trim();
            const chave = normalizar(nome);
            if (!chave) {
                continue;
            }

            let raca = porNome.get(chave);
            if (!raca) {
                raca = await this.racaRepository.save(this.racaRepository.create({ id: uuidv4(), nome }));
                porNome.set(chave, raca);
            }

            await this.equideoRepository.update({ id: equideo.id }, { racaId: raca.id });
        }

        this.logger.log(`${pendentes.length} equídeo(s) migrado(s) para o cadastro de raças`);
    }

    // Raças excluídas (soft delete) não entram na busca, então o nome delas pode ser reaproveitado
    private async validarNomeUnico(nome: string, ignorarId?: string): Promise<void> {
        const racas = await this.racaRepository.find();
        const jaExiste = racas.some(
            r => r.id !== ignorarId && normalizar(r.nome) === normalizar(nome),
        );

        if (jaExiste) {
            throw new ConflictException(`Raça "${nome}" já está cadastrada`);
        }
    }

    private async buscarPorId(id: string): Promise<Raca> {
        const raca = await this.racaRepository.findOneBy({ id });

        if (!raca) {
            throw new NotFoundException(`Raça com id ${id} não encontrada`);
        }

        return raca;
    }

    async create(dto: RacaDto): Promise<Raca> {
        await this.validarNomeUnico(dto.nome);

        const raca = this.racaRepository.create({
            id: uuidv4(),
            nome: dto.nome,
        });

        return await this.racaRepository.save(raca);
    }

    // Sem "q" devolve todas as raças; com "q" funciona como autocomplete
    async findAll(params: AutocompleteParameters = {}): Promise<Raca[]> {
        const racas = await this.racaRepository.find({
            order: { nome: 'ASC' },
        });

        if (!params.q) {
            return racas;
        }

        return sugerir(racas, (r) => r.nome, params.q, params.limite);
    }

    // Renomear a raça muda o nome em todos os equídeos que a usam
    async update(id: string, dto: RacaDto): Promise<Raca> {
        const raca = await this.buscarPorId(id);
        await this.validarNomeUnico(dto.nome, id);

        raca.nome = dto.nome;
        return await this.racaRepository.save(raca);
    }

    async remove(id: string): Promise<void> {
        await this.buscarPorId(id);
        await this.racaRepository.softDelete({ id });
    }
}
