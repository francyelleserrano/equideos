import { Module } from '@nestjs/common';
import { ResumoController } from './resumo.controller';
import { ResumoService } from './resumo.service';
import { Equideo } from '../entities/equideo.entity';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Local } from '../entities/local.entity';
import { Pelagem } from '../entities/pelagem.entity';
import { Foto } from '../entities/foto.entity';
import { StorageModule } from '../common/storage/storage.module';
import { Reproducao } from '../entities/reproducao.entity';
import { FichaSanitariaModule } from '../ficha-sanitaria/ficha-sanitaria.module';
import { Caracteristica } from '../entities/caracteristica.entity';

@Module({
    controllers: [ResumoController],
    providers: [ResumoService],
    imports: [
        TypeOrmModule.forFeature([Equideo, Foto, Local, Pelagem, Reproducao, Caracteristica]),
        StorageModule,
        FichaSanitariaModule,
    ]
})
export class ResumoModule {}
