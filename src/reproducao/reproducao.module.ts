import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ReproducaoController } from './reproducao.controller';
import { ReproducaoService } from './reproducao.service';
import { Reproducao } from '../entities/reproducao.entity';
import { Equideo } from '../entities/equideo.entity';

@Module({
    controllers: [ReproducaoController],
    providers: [ReproducaoService],
    imports: [TypeOrmModule.forFeature([Reproducao, Equideo])],
})
export class ReproducaoModule {}
