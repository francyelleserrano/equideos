import { Transform } from "class-transformer";
import { IsEmail, IsNotEmpty, IsString, MinLength } from "class-validator";
import { Perfil } from "../users/perfil.enum";

export class LoginDto {
    @Transform(({ value }) => typeof value === 'string' ? value.trim().toLowerCase() : value)
    @IsEmail({}, { message: 'Informe um email válido' })
    email: string;

    @IsString()
    @IsNotEmpty()
    senha: string;
}

export class TrocarSenhaDto {
    @IsString()
    @IsNotEmpty()
    senhaAtual: string;

    @IsString()
    @MinLength(8, { message: 'A nova senha deve conter no mínimo 8 caracteres' })
    novaSenha: string;
}

export class AuthResponseDto {
    token: string;
    expiresIn: number;
    trocarSenha: boolean;
}

export interface TokenPayload {
    sub: string;
    email?: string;
    nome: string;
    perfil?: Perfil;
    trocarSenha?: boolean;
}
