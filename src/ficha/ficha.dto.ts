import { IsEnum, IsInt, IsNotEmpty, IsOptional, IsString, IsUUID, MaxLength, Min, MinLength } from "class-validator";
import { Transform, Type } from "class-transformer";

export enum FichaSexoEnum {
    M = 'M',
    F = 'F',
    m = 'm',
    f = 'f'
}

export class FichaDto {
    @IsOptional()
    @IsUUID()
    id?: string;

    @IsString()
    @MinLength(3)
    @MaxLength(256)
    nome: string;

    @Transform(({ value }) => typeof value === 'string' ? value.toUpperCase() as FichaSexoEnum : value)
    @IsEnum(FichaSexoEnum)
    sexo: FichaSexoEnum;

    @Type(() => Number)
    @IsInt()
    @Min(0, { message: 'A idade não pode ser negativa' })
    idade: number;

    @IsNotEmpty()
    @IsString()
    @MaxLength(256)
    @MinLength(3)
    raca: string;

    @IsString()
    @MaxLength(256)
    @MinLength(3)
    pelagem: string;
}

export interface FindAllParameters {
    sexo: FichaSexoEnum;
    idade: number;
    raca: string;
    pelagem: string;
}