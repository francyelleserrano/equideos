import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { UserDto } from './user.dto';
import {v4 as uuid} from 'uuid';
import { hashSync as bcryptHashSync } from 'bcrypt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Usuario } from './entities/usuario.entity';
import { Perfil } from './perfil.enum';

@Injectable()
export class UsersService implements OnApplicationBootstrap {
    private readonly logger = new Logger(UsersService.name);

    constructor(
        @InjectRepository(Usuario)
        private readonly usuarioRepository: Repository<Usuario>,
        private readonly configService: ConfigService,
    ) {}

    // Em um banco sem nenhum admin, cria o primeiro a partir de ADMIN_NOME e ADMIN_SENHA
    async onApplicationBootstrap() {
        const nome = this.configService.get<string>('ADMIN_NOME');
        const senha = this.configService.get<string>('ADMIN_SENHA');

        if (!nome || !senha) {
            return;
        }

        const existeAdmin = await this.usuarioRepository.existsBy({ perfil: Perfil.ADMIN });
        if (existeAdmin) {
            return;
        }

        await this.create({ id: '', nome, senha, perfil: Perfil.ADMIN });
        this.logger.log(`Usuário admin "${nome}" criado a partir do .env`);
    }

    async create(newUser: UserDto) {
        newUser.id = uuid();
        newUser.senha = bcryptHashSync(newUser.senha, 10);
        newUser.perfil = newUser.perfil ?? Perfil.USUARIO;

        const usuario = this.usuarioRepository.create(newUser);

        await this.usuarioRepository.save(usuario);
    }

    async findByUserName(nome: string): Promise<Usuario | null> {
    
        return await this.usuarioRepository.findOneBy({ nome });

    }
} 
