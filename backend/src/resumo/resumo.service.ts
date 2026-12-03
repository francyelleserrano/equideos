import { HttpStatus, HttpException, Injectable, NotFoundException } from '@nestjs/common';
import { ResumoDto, ResumoSexoEnum, FindAllParameters } from './resumo.dto';
import { v4 as uuidv4 } from 'uuid';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Equideo } from '../entities/equideo.entity';
import { Foto } from '../entities/foto.entity';
import { Pelagem } from '../entities/pelagem.entity';
import { Raca } from '../entities/raca.entity';
import { Reproducao } from '../entities/reproducao.entity';
import { StorageService } from '../common/storage/storage.service';
import { FichaSanitariaService } from '../ficha-sanitaria/ficha-sanitaria.service';
import { normalizar } from '../common/autocomplete/autocomplete';

@Injectable()
export class ResumoService {
    constructor(
        @InjectRepository(Equideo)
        private readonly equideoRepository: Repository<Equideo>,
        @InjectRepository(Foto)
        private readonly fotoRepository: Repository<Foto>,
        @InjectRepository(Pelagem)
        private readonly pelagemRepository: Repository<Pelagem>,
        @InjectRepository(Raca)
        private readonly racaRepository: Repository<Raca>,
        @InjectRepository(Reproducao)
        private readonly reproducaoRepository: Repository<Reproducao>,
        private readonly storageService: StorageService,
        private readonly fichaSanitariaService: FichaSanitariaService,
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

    private async validarRaca(racaId: string): Promise<void> {
        const raca = await this.racaRepository.findOneBy({ id: racaId });

        if (!raca) {
            throw new HttpException(
                `Raça com id ${racaId} não encontrada`,
                HttpStatus.BAD_REQUEST
            );
        }
    }

    private async validarProgenitor(
        progenitorId: string,
        sexoEsperado: ResumoSexoEnum,
        papel: 'Pai' | 'Mãe',
        resumoId?: string,
    ): Promise<void> {
        if (progenitorId === resumoId) {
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

    private async validarFiliacao(resumo: ResumoDto): Promise<void> {
        if (resumo.paiId) {
            await this.validarProgenitor(resumo.paiId, ResumoSexoEnum.M, 'Pai', resumo.id);
        }

        if (resumo.maeId) {
            await this.validarProgenitor(resumo.maeId, ResumoSexoEnum.F, 'Mãe', resumo.id);
        }
    }

    // Quando o pai ou a mãe tem resumo cadastrado, o nome vem pela relação,
    // então o nome em texto livre é descartado para não haver dois valores.
    private montarFiliacao(resumo: ResumoDto) {
        let nomePai = resumo.nomePai;
        if (resumo.paiId) {
            nomePai = null;
        }

        let nomeMae = resumo.nomeMae;
        if (resumo.maeId) {
            nomeMae = null;
        }

        return {
            paiId: resumo.paiId,
            maeId: resumo.maeId,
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

    async create(resumo : ResumoDto): Promise<Equideo> {
        this.validarDataNascimento(resumo.dataNascimento);
        await this.validarPelagem(resumo.pelagemId);
        await this.validarRaca(resumo.racaId);
        await this.validarFiliacao(resumo);

        resumo.id = uuidv4();
        const equideo = this.equideoRepository.create({
            id: resumo.id,
            nome: resumo.nome,
            sexo: resumo.sexo,
            dataNascimento: resumo.dataNascimento,
            racaId: resumo.racaId,
            pelagemId: resumo.pelagemId,
            ...this.montarFiliacao(resumo),
        });
        const savedEquideo = await this.equideoRepository.save(equideo);
        await this.fichaSanitariaService.criarParaEquideo(resumo.id);

        if (resumo.fotos && resumo.fotos.length > 0) {
            await this.addFotos(resumo.id, resumo.fotos);
        }

        return this.findById(resumo.id);
    }

    async findById(id: string): Promise<Equideo> {
        const foundResumo = await this.equideoRepository.findOne({
            where: { id },
            relations: { fotos: true, pelagem: true, raca: true, pai: true, mae: true, caracteristicas: true },
            // Traz a pelagem e a raça mesmo que tenham sido excluídas (soft delete)
            withDeleted: true,
        });

        if (foundResumo) {
            return foundResumo;
        }

        throw new HttpException(
            `Resumo com id ${id} não encontrado`,
            HttpStatus.NOT_FOUND
        );
    }

    async findAll(params: FindAllParameters): Promise<Equideo[]> {
        const resumos = await this.equideoRepository.find({
            relations: { fotos: true, pelagem: true, raca: true, pai: true, mae: true },
            // Traz a pelagem e a raça mesmo que tenham sido excluídas (soft delete)
            withDeleted: true,
        });

        return resumos.filter(f => {
            let match = true;

            if (params.sexo != undefined && !f.sexo.toLowerCase().includes(params.sexo.toLowerCase())) {
                match = false;
            }

            if (params.racaId != undefined && f.racaId !== params.racaId) {
                match = false;
            }

            if (params.raca != undefined && !normalizar(f.raca?.nome ?? '').includes(normalizar(params.raca))) {
                match = false;
            }

            if (params.pelagemId != undefined && !f.pelagemId.toLowerCase().includes(params.pelagemId.toLowerCase())) {
                match = false;
            }

            return match;
        });
    }

    async update(resumo: ResumoDto): Promise<Equideo> {
        const foundResumo = await this.equideoRepository.findOneBy({
            id: resumo.id
        });

        if (foundResumo) {
            this.validarDataNascimento(resumo.dataNascimento);
            //o equídeo pode manter uma pelagem que já foi excluída (soft delete)
            if (resumo.pelagemId !== foundResumo.pelagemId) {
                await this.validarPelagem(resumo.pelagemId);
            }
            // o mesmo vale para a raça
            if (resumo.racaId !== foundResumo.racaId) {
                await this.validarRaca(resumo.racaId);
            }
            await this.validarFiliacao(resumo);

            await this.equideoRepository.save({
                id: resumo.id,
                nome: resumo.nome,
                sexo: resumo.sexo,
                dataNascimento: resumo.dataNascimento,
                racaId: resumo.racaId,
                pelagemId: resumo.pelagemId,
                ...this.montarFiliacao(resumo),
            });

            if (resumo.fotos && resumo.fotos.length > 0) {
                await this.addFotos(resumo.id!, resumo.fotos);
            }

            return this.findById(resumo.id!);
        }

        throw new HttpException(
            `Resumo com id ${resumo.id} não encontrado`,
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
        const foundResumo = await this.equideoRepository.findOne({
            where: { id },
            relations: { fotos: true },
        });

        if (foundResumo) {
            if (foundResumo.fotos && foundResumo.fotos.length > 0) {
                for (const foto of foundResumo.fotos) {
                    this.storageService.deleteFile(foto.url);
                }
            }

            // Os filhos mantêm o nome do pai ou da mãe que saiu
            await this.equideoRepository.update({ paiId: id }, { paiId: null, nomePai: foundResumo.nome });
            await this.equideoRepository.update({ maeId: id }, { maeId: null, nomeMae: foundResumo.nome });

            // As coberturas feitas por um garanhão que saiu mantêm o nome dele
            await this.reproducaoRepository.update({ reprodutorId: id }, { reprodutorId: null, nomeReprodutor: foundResumo.nome });

            await this.equideoRepository.remove(foundResumo);
            return;
        }

        throw new HttpException(
            `Resumo com id ${id} não encontrado`,
            HttpStatus.BAD_REQUEST
        );
    }
}
