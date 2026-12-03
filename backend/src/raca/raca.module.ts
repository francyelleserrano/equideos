import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RacaController } from './raca.controller';
import { RacaService } from './raca.service';
import { Raca } from '../entities/raca.entity';
import { Equideo } from '../entities/equideo.entity';

@Module({
    controllers: [RacaController],
    providers: [RacaService],
    imports: [TypeOrmModule.forFeature([Raca, Equideo])],
})
export class RacaModule {}
