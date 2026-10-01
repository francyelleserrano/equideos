import { HttpStatus, HttpException, Injectable, NotFoundException } from '@nestjs/common';
import { FichaDto, FichaSexoEnum, FindAllParameters } from './ficha.dto';
import { v4 as uuidv4 } from 'uuid';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Equideo } from './entities/equideo.entity';

@Injectable()
export class FichaService {
    constructor(
        @InjectRepository(Equideo)
        private readonly equideoRepository: Repository<Equideo>,
) {}



     async create(ficha : FichaDto){
        ficha.id = uuidv4();
        const equideo = this.equideoRepository.create({
            id: ficha.id,
            nome: ficha.nome,
            sexo: ficha.sexo,
            idade: ficha.idade,
            raca: ficha.raca,
            pelagemId: ficha.pelagemId,
        });
        await this.equideoRepository.save(equideo);
    }

    async findById(id: string): Promise<Equideo> {
        const foundFicha = await this.equideoRepository.findOneBy({ id });

        if (foundFicha) {
        return foundFicha;
    }

    throw new HttpException(
        `Ficha com id ${id} não encontrada`,
        HttpStatus.NOT_FOUND
    );
}

    async findAll(params: FindAllParameters): Promise<Equideo[]> {
    const fichas = await this.equideoRepository.find();

    return fichas.filter(f => {
        let match = true;

        if (params.sexo != undefined && !f.sexo.toLowerCase().includes(params.sexo.toLowerCase())) {
            match = false;
        }

        if (params.idade != undefined && Number(f.idade) !== Number(params.idade)) {
            match = false;
        }

        if (params.raca != undefined && !f.raca.toLowerCase().includes(params.raca.toLowerCase())) {
            match = false;
        }

        if (params.pelagemId != undefined && !f.pelagemId.toLowerCase().includes(params.pelagemId.toLowerCase())) {
            match = false;
        }

        return match;
    });
}

    async update(ficha: FichaDto) {
    const foundFicha = await this.equideoRepository.findOneBy({
        id: ficha.id
    });

    if (foundFicha) {
        await this.equideoRepository.save({
            id: ficha.id,
            nome: ficha.nome,
            sexo: ficha.sexo,
            idade: ficha.idade,
            raca: ficha.raca,
            pelagemId: ficha.pelagemId,
        });
        return;
    }

    throw new HttpException(
        `Ficha com id ${ficha.id} não encontrada`,
        HttpStatus.BAD_REQUEST
    );
}

        async remove(id: string) {
        const foundFicha = await this.equideoRepository.findOneBy({
            id
        });

        if (foundFicha) {
            await this.equideoRepository.remove(foundFicha);
            return;
        }

        throw new HttpException(
            `Ficha com id ${id} não encontrada`,
            HttpStatus.BAD_REQUEST
        );
    }
}
