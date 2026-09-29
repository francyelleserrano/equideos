import { Injectable } from '@nestjs/common';
import { UserDto } from './user.dto';
import {v4 as uuid} from 'uuid';
import { hashSync as bcryptHashSync } from 'bcrypt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Usuario } from './entities/usuario.entity';

@Injectable()
export class UsersService {
    constructor(
        @InjectRepository(Usuario)
        private readonly usuarioRepository: Repository<Usuario>,
    ) {}

    async create(newUser: UserDto) {
        newUser.id = uuid();
        newUser.senha = bcryptHashSync(newUser.senha, 10);

        const usuario = this.usuarioRepository.create(newUser);

        await this.usuarioRepository.save(usuario);
    }

    async findByUserName(nome: string): Promise<Usuario | null> {
    
        return await this.usuarioRepository.findOneBy({ nome });

    }
} 
