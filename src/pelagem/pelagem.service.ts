import { ConflictException, Injectable } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Pelagem } from '../ficha/entities/pelagem.entity';
import { PelagemDto } from './pelagem.dto';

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

    async findAll(): Promise<Pelagem[]> {
        return await this.pelagemRepository.find({
            order: { nome: 'ASC' },
        });
    }
}
