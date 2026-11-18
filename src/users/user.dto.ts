import { IsEnum, IsNotEmpty, IsOptional, IsString, MaxLength, MinLength } from "class-validator";
import { Perfil } from "./perfil.enum";

export class UserDto {

    id: string;

    @IsString()
    @IsNotEmpty()
    @MaxLength(256)
    @MinLength(3)
    nome: string;

    @IsNotEmpty()
    @IsString()
    @MinLength(4, { message: 'A senha deve conter no mínimo 4 caracteres' })
    senha: string;

    @IsOptional()
    @IsEnum(Perfil, { message: 'O perfil deve ser "admin" ou "usuario"' })
    perfil?: Perfil;
}
