import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Pelagem } from '../entities/pelagem.entity';
import { PelagemDto } from './pelagem.dto';
import { AutocompleteParameters } from '../common/autocomplete/autocomplete.dto';
import { sugerir } from '../common/autocomplete/autocomplete';

@Injectable()
export class PelagemService {
    constructor(
        @InjectRepository(Pelagem)
        private readonly pelagemRepository: Repository<Pelagem>,
    ) {}

    // Pelagens excluídas (soft delete) não entram na busca, então o nome delas pode ser reaproveitado
    private async validarNomeUnico(nome: string, ignorarId?: string): Promise<void> {
        const pelagens = await this.pelagemRepository.find();
        const jaExiste = pelagens.some(
            p => p.id !== ignorarId && p.nome.toLowerCase() === nome.toLowerCase(),
        );

        if (jaExiste) {
            throw new ConflictException(`Pelagem "${nome}" já está cadastrada`);
        }
    }

    private async buscarPorId(id: string): Promise<Pelagem> {
        const pelagem = await this.pelagemRepository.findOneBy({ id });

        if (!pelagem) {
            throw new NotFoundException(`Pelagem com id ${id} não encontrada`);
        }

        return pelagem;
    }

    async create(dto: PelagemDto): Promise<Pelagem> {
        await this.validarNomeUnico(dto.nome);

        const pelagem = this.pelagemRepository.create({
            id: uuidv4(),
            nome: dto.nome,
        });

        return await this.pelagemRepository.save(pelagem);
    }

    // Sem "q" devolve todas as pelagens; com "q" funciona como autocomplete
    async findAll(params: AutocompleteParameters = {}): Promise<Pelagem[]> {
        const pelagens = await this.pelagemRepository.find({
            order: { nome: 'ASC' },
        });

        if (!params.q) {
            return pelagens;
        }

        return sugerir(pelagens, (p) => p.nome, params.q, params.limite);
    }

    async update(id: string, dto: PelagemDto): Promise<Pelagem> {
        const pelagem = await this.buscarPorId(id);
        await this.validarNomeUnico(dto.nome, id);

        pelagem.nome = dto.nome;
        return await this.pelagemRepository.save(pelagem);
    }

    async remove(id: string): Promise<void> {
        await this.buscarPorId(id);
        await this.pelagemRepository.softDelete({ id });
    }
}
