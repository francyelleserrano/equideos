import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CaracteristicaController } from './caracteristica.controller';
import { CaracteristicaService } from './caracteristica.service';
import { Caracteristica } from '../entities/caracteristica.entity';
import { Equideo } from '../entities/equideo.entity';

@Module({
    controllers: [CaracteristicaController],
    providers: [CaracteristicaService],
    imports: [TypeOrmModule.forFeature([Caracteristica, Equideo])],
})
export class CaracteristicaModule {}
