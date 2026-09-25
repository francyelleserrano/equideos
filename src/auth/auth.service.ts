import { Injectable, UnauthorizedException } from '@nestjs/common';
import { UsersService } from 'src/users/users.service';
import { JwtService } from '@nestjs/jwt';
import { compareSync as bcryptCompareSync } from 'bcrypt';
import { Auth } from 'typeorm';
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

    signIn(nome: string, senha: string): AuthResponseDto {
        const foundUser = this.usersService.findByUserName(nome);

        if (!foundUser || !bcryptCompareSync(senha, foundUser.senha)) {
            throw new UnauthorizedException();
        }

        const payload = { sub: foundUser.id, nome: foundUser.nome };

        const token = this.jwtService.sign(payload);

        return { token, expiresIn: this.jwtExpirationTimeInSeconds };
    }
}
