import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FichaSanitariaController } from './ficha-sanitaria.controller';
import { FichaSanitariaService } from './ficha-sanitaria.service';
import { FichaSanitaria } from '../entities/ficha-sanitaria.entity';
import { Atendimento } from '../entities/atendimento.entity';
import { Vacinacao } from '../entities/vacinacao.entity';

@Module({
    controllers: [FichaSanitariaController],
    providers: [FichaSanitariaService],
    imports: [TypeOrmModule.forFeature([FichaSanitaria, Atendimento, Vacinacao])],
    exports: [FichaSanitariaService],
})
export class FichaSanitariaModule {}
