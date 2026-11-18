import { Param, Get, Body, Controller, Post, Put, Delete, Query, UseInterceptors, UploadedFiles, BadRequestException } from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { ResumoDto, AddFotosUrlsDto } from './resumo.dto';
import type { FindAllParameters } from './resumo.dto';
import { ResumoService } from './resumo.service';
import { Equideo } from '../entities/equideo.entity';
import { StorageService, UploadedFile } from '../common/storage/storage.service';
import * as fs from 'fs';
import { AutocompleteParameters } from '../common/autocomplete/autocomplete.dto';

@Controller('resumo')
export class ResumoController {

    constructor(
        private readonly resumoService: ResumoService,
        private readonly storageService: StorageService,
    ) {}

    @Post()
    async create(@Body() resumo: ResumoDto): Promise<Equideo> {
        return await this.resumoService.create(resumo);
    }

    @Get('/racas')
    async findRacas(@Query() params: AutocompleteParameters): Promise<string[]> {
        return await this.resumoService.findRacas(params);
    }

    @Get('/:id')
    async findById(@Param('id') id: string): Promise<Equideo> {
        return await this.resumoService.findById(id);
    }

    @Get()
    async findAll(@Query() params: FindAllParameters) : Promise<Equideo[]> {
        return await this.resumoService.findAll(params);
    }

    @Put()
    async update(@Body() resumo: ResumoDto): Promise<Equideo> {
        return await this.resumoService.update(resumo);
    }

    @Post('/:id/fotos')
    @UseInterceptors(FilesInterceptor('files', 10, {
        storage: diskStorage({
            destination: (req, file, cb) => {
                const uploadPath = './uploads';
                if (!fs.existsSync(uploadPath)) {
                    fs.mkdirSync(uploadPath, { recursive: true });
                }
                cb(null, uploadPath);
            },
            filename: (req, file, cb) => {
                const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
                const ext = extname(file.originalname);
                cb(null, `foto-${uniqueSuffix}${ext}`);
            }
        }),
        fileFilter: (req, file, cb) => {
            if (!file.mimetype.match(/\/(jpg|jpeg|png|gif|webp)$/i)) {
                return cb(new BadRequestException('Apenas arquivos de imagem (jpg, jpeg, png, gif, webp) são permitidos!'), false);
            }
            cb(null, true);
        }
    }))
    async uploadFotos(
        @Param('id') id: string,
        @UploadedFiles() files: UploadedFile[]
    ) {
        const photoPaths = this.storageService.saveFiles(files);
        await this.resumoService.addFotos(id, photoPaths);
        return this.resumoService.findById(id);
    }

    @Post('/:id/fotos/urls')
    async addFotosUrls(
        @Param('id') id: string,
        @Body() body: AddFotosUrlsDto
    ) {
        await this.resumoService.addFotos(id, body.fotos);
        return this.resumoService.findById(id);
    }

    @Delete('/:id/fotos/:fotoId')
    async removeFoto(
        @Param('id') id: string,
        @Param('fotoId') fotoId: string
    ) {
        await this.resumoService.removeFoto(id, fotoId);
        return this.resumoService.findById(id);
    }

    @Delete('/:id')
    async remove(@Param('id') id: string): Promise<void> {
        return await this.resumoService.remove(id);
    }
}
