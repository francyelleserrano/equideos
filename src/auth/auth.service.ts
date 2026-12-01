import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import { UsersService } from '../users/users.service';
import { JwtService } from '@nestjs/jwt';
import { compareSync as bcryptCompareSync } from 'bcrypt';
import { AuthResponseDto, TokenPayload } from './auth.dto';
import { ConfigService } from '@nestjs/config';
import { Usuario } from '../users/entities/usuario.entity';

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

    async signIn(email: string, senha: string): Promise<AuthResponseDto> {
        const foundUser = await this.usersService.findByEmail(email);

        if (!foundUser || !bcryptCompareSync(senha, foundUser.senha)) {
            throw new UnauthorizedException('Email ou senha incorretos');
        }

        return this.emitirToken(foundUser);
    }

    // Troca de senha feita pela própria pessoa (obrigatória no primeiro acesso).
    // Retorna um token novo, já sem a pendência de troca.
    async trocarSenha(idUsuario: string, senhaAtual: string, novaSenha: string): Promise<AuthResponseDto> {
        const usuario = await this.usersService.findById(idUsuario);

        if (!usuario || !bcryptCompareSync(senhaAtual, usuario.senha)) {
            throw new UnauthorizedException('Senha atual incorreta');
        }
        if (senhaAtual === novaSenha) {
            throw new BadRequestException('A nova senha deve ser diferente da atual');
        }

        const atualizado = await this.usersService.definirSenhaPropria(usuario, novaSenha);

        return this.emitirToken(atualizado);
    }

    private emitirToken(usuario: Usuario): AuthResponseDto {
        const payload: TokenPayload = {
            sub: usuario.id,
            email: usuario.email,
            nome: usuario.nome,
            perfil: usuario.perfil,
            trocarSenha: usuario.trocarSenha,
        };

        const token = this.jwtService.sign(payload);

        return { token, expiresIn: this.jwtExpirationTimeInSeconds, trocarSenha: usuario.trocarSenha };
    }
}
