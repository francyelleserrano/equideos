import { IsNotEmpty, IsString, IsUUID, MaxLength, Min, MinLength } from "class-validator";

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
}