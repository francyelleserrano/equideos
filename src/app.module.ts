import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { FichaModule } from './ficha/ficha.module';
import { UsersModule } from './users/users.module';
import { AuthModule } from './auth/auth.module';
import { PelagemModule } from './pelagem/pelagem.module';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';

import { APP_GUARD } from '@nestjs/core';
import { AuthGuard } from './auth/auth.guard';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true}),

    TypeOrmModule.forRoot({
      type: 'better-sqlite3',
      database:'database.sqlite',
      autoLoadEntities: true,
      synchronize: true,
    }),

    FichaModule, UsersModule, AuthModule, PelagemModule],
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
