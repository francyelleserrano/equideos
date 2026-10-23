import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PelagemController } from './pelagem.controller';
import { PelagemService } from './pelagem.service';
import { Pelagem } from '../ficha/entities/pelagem.entity';

@Module({
    controllers: [PelagemController],
    providers: [PelagemService],
    imports: [TypeOrmModule.forFeature([Pelagem])],
})
export class PelagemModule {}
