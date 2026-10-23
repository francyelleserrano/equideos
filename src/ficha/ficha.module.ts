import { Module } from '@nestjs/common';
import { FichaController } from './ficha.controller';
import { FichaService } from './ficha.service';
import { Equideo } from './entities/equideo.entity';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Local } from './entities/local.entity';
import { Caracteristica } from './entities/caracteristica.entity';
import { Pelagem } from './entities/pelagem.entity';
import { Foto } from './entities/foto.entity';
import { StorageModule } from '../common/storage/storage.module';
import { Reproducao } from './entities/reproducao.entity';

@Module({
    controllers: [FichaController],
    providers: [FichaService],
    imports: [
        TypeOrmModule.forFeature([Equideo, Foto, Local, Caracteristica, Pelagem, Reproducao]),
        StorageModule
    ]
})
export class FichaModule {}
