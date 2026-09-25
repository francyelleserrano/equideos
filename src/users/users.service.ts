import { Injectable } from '@nestjs/common';
import { UserDto } from './user.dto';
import {v4 as uuid} from 'uuid';
import { hashSync as bcryptHashSync } from 'bcrypt';

@Injectable()
export class UsersService {
    //para não mexer com banco de dados agora, vou armazenar localmente em um array
    private readonly users: UserDto[] = []

    create(newUser: UserDto){
        newUser.id = uuid();
        newUser.senha = bcryptHashSync(newUser.senha, 10);
        this.users.push(newUser);
        console.log(this.users);
    }

    findByUserName(nome: string): UserDto | undefined {
        return this.users.find(user => user.nome === nome);
    }
} 
