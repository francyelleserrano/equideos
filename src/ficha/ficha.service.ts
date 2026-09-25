import { HttpStatus, HttpException, Injectable, NotFoundException } from '@nestjs/common';
import { FichaDto, FichaSexoEnum, FindAllParameters } from './ficha.dto';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class FichaService {

//vou criar um array em memória para não ter que usar banco nesse momento
    private fichas: FichaDto[] = [];

    create(ficha : FichaDto){
        ficha.id = uuidv4();
        this.fichas.push(ficha);
    }

    findById(id: string): FichaDto {
        const foundFicha = this.fichas.filter(f => f.id === id);

        if (foundFicha.length){
            return foundFicha[0];
        }

        throw new HttpException(`Ficha com id ${id} não encontrada`, HttpStatus.NOT_FOUND);
    }

    findAll(params: FindAllParameters): FichaDto[] {
        return this.fichas.filter(f => {
            let match = true;

            if (params.sexo != undefined && !f.sexo.toLowerCase().includes(params.sexo.toLowerCase())){
                match = false;
            }

            if (params.idade != undefined && Number(f.idade) !== Number(params.idade)){
                match = false;
            }

            if (params.raca != undefined && !f.raca.toLowerCase().includes(params.raca.toLowerCase())){
                match = false;
            }

            if (params.pelagem != undefined && !f.pelagem.toLowerCase().includes(params.pelagem.toLowerCase())){
                match = false;
            }

            return match;
        })
    }

    update(ficha: FichaDto){
        let fichaIndex = this.fichas.findIndex(f => f.id === ficha.id);

        if(fichaIndex >= 0){
            this.fichas[fichaIndex] = ficha;
            return;
        }

        throw new HttpException(`Ficha com id ${ficha.id} não encontrada`, HttpStatus.BAD_REQUEST);
    }

    remove(id: string){
        let fichaIndex = this.fichas.findIndex(f => f.id === id);

        if(fichaIndex >= 0){
            this.fichas.splice(fichaIndex, 1);
            return;
        }

        throw new HttpException(`Ficha com id ${id} não encontrada`, HttpStatus.BAD_REQUEST);
    }
}
