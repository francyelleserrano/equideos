import { Param, Get, Body, Controller, Post, Put, Delete, Query, UseInterceptors, UploadedFiles, BadRequestException } from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { FichaDto, AddFotosUrlsDto } from './ficha.dto';
import type { FindAllParameters } from './ficha.dto';
import { FichaService } from './ficha.service';
import { Equideo } from './entities/equideo.entity';
import { StorageService, UploadedFile } from '../common/storage/storage.service';
import * as fs from 'fs';

@Controller('ficha')
export class FichaController {

    constructor(
        private readonly fichaService: FichaService,
        private readonly storageService: StorageService,
    ) {}

    @Post()
    async create(@Body() ficha: FichaDto): Promise<Equideo> {
        return await this.fichaService.create(ficha);
    }

    @Get('/:id')
    async findById(@Param('id') id: string): Promise<Equideo> {
        return await this.fichaService.findById(id);
    }

    @Get()
    async findAll(@Query() params: FindAllParameters) : Promise<Equideo[]> {
        return await this.fichaService.findAll(params);
    }

    @Put()
    async update(@Body() ficha: FichaDto): Promise<Equideo> {
        return await this.fichaService.update(ficha);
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
        await this.fichaService.addFotos(id, photoPaths);
        return this.fichaService.findById(id);
    }

    @Post('/:id/fotos/urls')
    async addFotosUrls(
        @Param('id') id: string,
        @Body() body: AddFotosUrlsDto
    ) {
        await this.fichaService.addFotos(id, body.fotos);
        return this.fichaService.findById(id);
    }

    @Delete('/:id/fotos/:fotoId')
    async removeFoto(
        @Param('id') id: string,
        @Param('fotoId') fotoId: string
    ) {
        await this.fichaService.removeFoto(id, fotoId);
        return this.fichaService.findById(id);
    }

    @Delete('/:id')
    async remove(@Param('id') id: string): Promise<void> {
        return await this.fichaService.remove(id);
    }
}
