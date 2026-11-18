import { ConflictException, Injectable } from '@nestjs/common';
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

    async create(dto: PelagemDto): Promise<Pelagem> {
        const pelagens = await this.pelagemRepository.find();
        const jaExiste = pelagens.some(p => p.nome.toLowerCase() === dto.nome.toLowerCase());

        if (jaExiste) {
            throw new ConflictException(`Pelagem "${dto.nome}" já está cadastrada`);
        }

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
}
