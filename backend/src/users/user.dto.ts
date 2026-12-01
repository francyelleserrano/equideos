import { Transform } from "class-transformer";
import { IsEmail, IsIn, IsNotEmpty, IsOptional, IsString, MaxLength, MinLength } from "class-validator";
import { Perfil, PERFIS_ATRIBUIVEIS } from "./perfil.enum";

const MENSAGEM_PERFIL = 'O perfil deve ser "admin" ou "usuario"';
const MENSAGEM_SENHA = 'A senha deve conter no mínimo 4 caracteres';

export class CriarUsuarioDto {

    @IsString()
    @IsNotEmpty()
    @MaxLength(256)
    @MinLength(3)
    nome: string;

    @Transform(({ value }) => typeof value === 'string' ? value.trim().toLowerCase() : value)
    @IsEmail({}, { message: 'Informe um email válido' })
    @MaxLength(256)
    email: string;

    // Senha provisória: a pessoa troca no primeiro acesso
    @IsNotEmpty()
    @IsString()
    @MinLength(4, { message: MENSAGEM_SENHA })
    senha: string;

    @IsOptional()
    @IsIn(PERFIS_ATRIBUIVEIS, { message: MENSAGEM_PERFIL })
    perfil?: Perfil;
}

export class AlterarPerfilDto {
    @IsIn(PERFIS_ATRIBUIVEIS, { message: MENSAGEM_PERFIL })
    perfil: Perfil;
}

export class RedefinirSenhaDto {
    @IsNotEmpty()
    @IsString()
    @MinLength(4, { message: MENSAGEM_SENHA })
    senha: string;
}

export class UsuarioResponseDto {
    id: string;
    nome: string;
    email?: string;
    perfil: Perfil;
    trocarSenha: boolean;
}
