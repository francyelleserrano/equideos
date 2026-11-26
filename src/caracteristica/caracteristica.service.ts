import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { Caracteristica, VistaCaracteristica } from '../entities/caracteristica.entity';
import { Equideo } from '../entities/equideo.entity';
import { CaracteristicaDto } from './caracteristica.dto';

@Injectable()
export class CaracteristicaService {
    constructor(
        @InjectRepository(Caracteristica)
        private readonly caracteristicaRepository: Repository<Caracteristica>,
        @InjectRepository(Equideo)
        private readonly equideoRepository: Repository<Equideo>,
    ) {}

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

    // Só encontra a característica se ela for do equídeo informado
    private async findCaracteristica(equideoId: string, caracteristicaId: string): Promise<Caracteristica> {
        const caracteristica = await this.caracteristicaRepository.findOneBy({ id: caracteristicaId, equideoId });

        if (!caracteristica) {
            throw new HttpException(
                `Característica com id ${caracteristicaId} não encontrada para este equídeo`,
                HttpStatus.NOT_FOUND
            );
        }

        return caracteristica;
    }

    private montarCaracteristica(equideoId: string, dto: CaracteristicaDto) {
        return {
            equideoId,
            nome: dto.nome,
            vista: dto.vista,
            coordenadaX: dto.coordenadaX,
            coordenadaY: dto.coordenadaY,
            imagem: dto.imagem ?? null,
            alt: dto.alt || dto.nome,
        };
    }

    async findByEquideo(equideoId: string, vista?: VistaCaracteristica): Promise<Caracteristica[]> {
        await this.findEquideo(equideoId);

        return await this.caracteristicaRepository.find({
            where: vista ? { equideoId, vista } : { equideoId },
            order: { vista: 'ASC', nome: 'ASC' },
        });
    }

    async create(equideoId: string, dto: CaracteristicaDto): Promise<Caracteristica> {
        await this.findEquideo(equideoId);

        const caracteristica = this.caracteristicaRepository.create({
            id: uuidv4(),
            ...this.montarCaracteristica(equideoId, dto),
        });

        return await this.caracteristicaRepository.save(caracteristica);
    }

    async update(equideoId: string, caracteristicaId: string, dto: CaracteristicaDto): Promise<Caracteristica> {
        await this.findEquideo(equideoId);
        await this.findCaracteristica(equideoId, caracteristicaId);

        return await this.caracteristicaRepository.save({
            id: caracteristicaId,
            ...this.montarCaracteristica(equideoId, dto),
        });
    }

    async remove(equideoId: string, caracteristicaId: string): Promise<void> {
        const caracteristica = await this.findCaracteristica(equideoId, caracteristicaId);

        await this.caracteristicaRepository.remove(caracteristica);
    }
}
