import { Module } from '@nestjs/common';
import { FichaController } from './ficha.controller';
import { FichaService } from './ficha.service';
import { Equideo } from './entities/equideo.entity';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Local } from './entities/local.entity';
import { Pelagem } from './entities/pelagem.entity';
import { Foto } from './entities/foto.entity';
import { StorageModule } from '../common/storage/storage.module';
import { Reproducao } from './entities/reproducao.entity';
import { FichaSanitaria } from './entities/ficha-sanitaria.entity';
import { Atendimento } from './entities/atendimento.entity';
import { Vacinacao } from './entities/vacinacao.entity';
@Module({
    controllers: [FichaController],
    providers: [FichaService],
    imports: [
        TypeOrmModule.forFeature([Equideo, Foto, Local, Pelagem, Reproducao, FichaSanitaria, Atendimento, Vacinacao]),
        StorageModule
    ]
})
export class FichaModule {}
