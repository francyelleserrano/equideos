import { Module } from '@nestjs/common';
import { FichaController } from './ficha.controller';
import { FichaService } from './ficha.service';
import { Equideo } from './entities/equideo.entity';
import { TypeOrmModule } from '@nestjs/typeorm';

@Module({
    controllers: [FichaController],
    providers: [FichaService],
    imports: [TypeOrmModule.forFeature([Equideo])]
})
export class FichaModule {}
