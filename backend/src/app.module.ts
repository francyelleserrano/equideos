import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ResumoModule } from './resumo/resumo.module';
import { UsersModule } from './users/users.module';
import { AuthModule } from './auth/auth.module';
import { PelagemModule } from './pelagem/pelagem.module';
import { RacaModule } from './raca/raca.module';
import { FichaSanitariaModule } from './ficha-sanitaria/ficha-sanitaria.module';
import { ReproducaoModule } from './reproducao/reproducao.module';
import { CaracteristicaModule } from './caracteristica/caracteristica.module';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';

import { APP_GUARD } from '@nestjs/core';
import { AuthGuard } from './auth/auth.guard';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true}),

    TypeOrmModule.forRoot({
      type: 'better-sqlite3',
      database: process.env.DB_PATH || 'database.sqlite',
      autoLoadEntities: true,
      synchronize: true,
    }),

    ResumoModule, UsersModule, AuthModule, PelagemModule, RacaModule, FichaSanitariaModule, ReproducaoModule, CaracteristicaModule],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: AuthGuard,
    },
  ],
})
export class AppModule {}
