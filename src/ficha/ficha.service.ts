import { HttpStatus, HttpException, Injectable, NotFoundException } from '@nestjs/common';
import { FichaDto, FichaSexoEnum, FindAllParameters } from './ficha.dto';
import { v4 as uuidv4 } from 'uuid';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Equideo } from './entities/equideo.entity';
import { Foto } from './entities/foto.entity';
import { Pelagem } from './entities/pelagem.entity';
import { StorageService } from '../common/storage/storage.service';

@Injectable()
export class FichaService {
    constructor(
        @InjectRepository(Equideo)
        private readonly equideoRepository: Repository<Equideo>,
        @InjectRepository(Foto)
        private readonly fotoRepository: Repository<Foto>,
        @InjectRepository(Pelagem)
        private readonly pelagemRepository: Repository<Pelagem>,
        private readonly storageService: StorageService,
    ) {}

    private async validarPelagem(pelagemId: string): Promise<void> {
        const pelagem = await this.pelagemRepository.findOneBy({ id: pelagemId });

        if (!pelagem) {
            throw new HttpException(
                `Pelagem com id ${pelagemId} não encontrada`,
                HttpStatus.BAD_REQUEST
            );
        }
    }

    private async validarProgenitor(
        progenitorId: string,
        sexoEsperado: FichaSexoEnum,
        papel: 'Pai' | 'Mãe',
        fichaId?: string,
    ): Promise<void> {
        if (progenitorId === fichaId) {
            throw new HttpException(
                `O equídeo não pode ser ${papel.toLowerCase()} de si mesmo`,
                HttpStatus.BAD_REQUEST
            );
        }

        const progenitor = await this.equideoRepository.findOneBy({ id: progenitorId });

        if (!progenitor) {
            throw new HttpException(
                `${papel} com id ${progenitorId} não encontrado(a)`,
                HttpStatus.BAD_REQUEST
            );
        }

        if (progenitor.sexo.toUpperCase() !== sexoEsperado) {
            const exigencia = papel === 'Pai' ? 'O pai precisa ser um macho' : 'A mãe precisa ser uma fêmea';
            throw new HttpException(exigencia, HttpStatus.BAD_REQUEST);
        }
    }

    private async validarFiliacao(ficha: FichaDto): Promise<void> {
        if (ficha.paiId) {
            await this.validarProgenitor(ficha.paiId, FichaSexoEnum.M, 'Pai', ficha.id);
        }

        if (ficha.maeId) {
            await this.validarProgenitor(ficha.maeId, FichaSexoEnum.F, 'Mãe', ficha.id);
        }
    }

    // Quando o pai ou a mãe tem ficha no plantel, o nome vem pela relação,
    // então o nome em texto livre é descartado para não haver dois valores.
    private montarFiliacao(ficha: FichaDto) {
        let nomePai = ficha.nomePai;
        if (ficha.paiId) {
            nomePai = null;
        }

        let nomeMae = ficha.nomeMae;
        if (ficha.maeId) {
            nomeMae = null;
        }

        return {
            paiId: ficha.paiId,
            maeId: ficha.maeId,
            nomePai,
            nomeMae,
        };
    }

    private validarDataNascimento(dataNascimento: string): void {
        const agora = new Date();
        const ano = agora.getFullYear();
        const mes = String(agora.getMonth() + 1).padStart(2, '0');
        const dia = String(agora.getDate()).padStart(2, '0');
        const hoje = `${ano}-${mes}-${dia}`;

        // As datas estão no formato AAAA-MM-DD, então a comparação de texto segue a ordem do calendário
        if (dataNascimento > hoje) {
            throw new HttpException(
                'A data de nascimento não pode ser no futuro',
                HttpStatus.BAD_REQUEST
            );
        }
    }

    // Calcula a data prevista do parto considerando aproximadamente 340 dias após a cobertura.
    private calcularDataPrevistaParto(dataCobertura: string): string {
        const data = new Date(`${dataCobertura}T12:00:00`);
        data.setDate(data.getDate() + 340);
        
        const ano = data.getFullYear();
        const mes = String(data.getMonth() + 1).padStart(2, '0');
        const dia = String(data.getDate()).padStart(2, '0');

        return `${ano}-${mes}-${dia}`;
    }




    async create(ficha : FichaDto): Promise<Equideo> {
        this.validarDataNascimento(ficha.dataNascimento);
        await this.validarPelagem(ficha.pelagemId);
        await this.validarFiliacao(ficha);

        ficha.id = uuidv4();
        const equideo = this.equideoRepository.create({
            id: ficha.id,
            nome: ficha.nome,
            sexo: ficha.sexo,
            dataNascimento: ficha.dataNascimento,
            raca: ficha.raca,
            pelagemId: ficha.pelagemId,
            ...this.montarFiliacao(ficha),
        });
        const savedEquideo = await this.equideoRepository.save(equideo);

        if (ficha.fotos && ficha.fotos.length > 0) {
            await this.addFotos(ficha.id, ficha.fotos);
        }

        return this.findById(ficha.id);
    }

    async findById(id: string): Promise<Equideo> {
        const foundFicha = await this.equideoRepository.findOne({
            where: { id },
            relations: { fotos: true, pelagem: true, pai: true, mae: true },
        });

        if (foundFicha) {
            return foundFicha;
        }

        throw new HttpException(
            `Ficha com id ${id} não encontrada`,
            HttpStatus.NOT_FOUND
        );
    }

    async findAll(params: FindAllParameters): Promise<Equideo[]> {
        const fichas = await this.equideoRepository.find({
            relations: { fotos: true, pelagem: true, pai: true, mae: true },
        });

        return fichas.filter(f => {
            let match = true;

            if (params.sexo != undefined && !f.sexo.toLowerCase().includes(params.sexo.toLowerCase())) {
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

    async update(ficha: FichaDto): Promise<Equideo> {
        const foundFicha = await this.equideoRepository.findOneBy({
            id: ficha.id
        });

        if (foundFicha) {
            this.validarDataNascimento(ficha.dataNascimento);
            await this.validarPelagem(ficha.pelagemId);
            await this.validarFiliacao(ficha);

            await this.equideoRepository.save({
                id: ficha.id,
                nome: ficha.nome,
                sexo: ficha.sexo,
                dataNascimento: ficha.dataNascimento,
                raca: ficha.raca,
                pelagemId: ficha.pelagemId,
                ...this.montarFiliacao(ficha),
            });

            if (ficha.fotos && ficha.fotos.length > 0) {
                await this.addFotos(ficha.id!, ficha.fotos);
            }

            return this.findById(ficha.id!);
        }

        throw new HttpException(
            `Ficha com id ${ficha.id} não encontrada`,
            HttpStatus.BAD_REQUEST
        );
    }

    async addFotos(equideoId: string, urls: string[]): Promise<Foto[]> {
        await this.findById(equideoId); // Garante que o equídeo existe

        const fotoEntities = urls.map(url => this.fotoRepository.create({
            id: uuidv4(),
            url,
            equideoId,
        }));

        return await this.fotoRepository.save(fotoEntities);
    }

    async removeFoto(equideoId: string, fotoId: string): Promise<void> {
        const foto = await this.fotoRepository.findOneBy({ id: fotoId, equideoId });

        if (!foto) {
            throw new HttpException(
                `Foto com id ${fotoId} não encontrada para este equídeo`,
                HttpStatus.NOT_FOUND
            );
        }

        await this.fotoRepository.remove(foto);
        this.storageService.deleteFile(foto.url);
    }

    async remove(id: string): Promise<void> {
        const foundFicha = await this.equideoRepository.findOne({
            where: { id },
            relations: { fotos: true },
        });

        if (foundFicha) {
            if (foundFicha.fotos && foundFicha.fotos.length > 0) {
                for (const foto of foundFicha.fotos) {
                    this.storageService.deleteFile(foto.url);
                }
            }

            // Os filhos mantêm o nome do pai ou da mãe que saiu
            await this.equideoRepository.update({ paiId: id }, { paiId: null, nomePai: foundFicha.nome });
            await this.equideoRepository.update({ maeId: id }, { maeId: null, nomeMae: foundFicha.nome });

            await this.equideoRepository.remove(foundFicha);
            return;
        }

        throw new HttpException(
            `Ficha com id ${id} não encontrada`,
            HttpStatus.BAD_REQUEST
        );
    }
}
