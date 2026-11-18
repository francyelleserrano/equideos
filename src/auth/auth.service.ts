import { Injectable, UnauthorizedException } from '@nestjs/common';
import { UsersService } from '../users/users.service';
import { JwtService } from '@nestjs/jwt';
import { compareSync as bcryptCompareSync } from 'bcrypt';
import { AuthResponseDto } from './auth.dto';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class AuthService {
    private jwtExpirationTimeInSeconds: number;
    constructor(
        private readonly usersService: UsersService,
        private readonly jwtService: JwtService,
        private readonly configService: ConfigService
    ) {
        this.jwtExpirationTimeInSeconds = Number(this.configService.getOrThrow('JWT_EXPIRATION_TIME'));
    }

    async signIn(nome: string, senha: string): Promise<AuthResponseDto> {
        const foundUser = await this.usersService.findByUserName(nome);

        if (!foundUser || !bcryptCompareSync(senha, foundUser.senha)) {
            throw new UnauthorizedException();
        }

        const payload = { sub: foundUser.id, nome: foundUser.nome, perfil: foundUser.perfil };

        const token = this.jwtService.sign(payload);

        return { token, expiresIn: this.jwtExpirationTimeInSeconds };
    }
}
