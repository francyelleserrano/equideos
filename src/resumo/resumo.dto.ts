import { IsArray, IsDateString, IsEnum, IsNotEmpty, IsOptional, IsString, IsUUID, Matches, MaxLength, MinLength } from "class-validator";
import { Transform } from "class-transformer";

export enum ResumoSexoEnum {
    M = 'M',
    F = 'F',
    m = 'm',
    f = 'f'
}

export class ResumoDto {
    @IsOptional()
    @IsUUID()
    id?: string;

    @IsString()
    @MinLength(3)
    @MaxLength(256)
    nome!: string;

    @Transform(({ value }) => typeof value === 'string' ? value.toUpperCase() as ResumoSexoEnum : value)
    @IsEnum(ResumoSexoEnum)
    sexo!: ResumoSexoEnum;

    @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'A data de nascimento deve estar no formato AAAA-MM-DD' })
    @IsDateString({ strict: true }, { message: 'A data de nascimento não é uma data válida' })
    dataNascimento!: string;

    @IsNotEmpty()
    @IsString()
    @MaxLength(256)
    @MinLength(3)
    raca!: string;

    @IsUUID()
    pelagemId!: string;

    @IsOptional()
    @IsUUID()
    paiId?: string | null;

    @IsOptional()
    @IsUUID()
    maeId?: string | null;

    @IsOptional()
    @IsString()
    @MaxLength(256)
    nomePai?: string | null;

    @IsOptional()
    @IsString()
    @MaxLength(256)
    nomeMae?: string | null;

    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    @IsNotEmpty({ each: true })
    fotos?: string[];
}

export class AddFotosUrlsDto {
    @IsArray()
    @IsString({ each: true })
    @IsNotEmpty({ each: true })
    fotos!: string[];
}

export interface FindAllParameters {
    sexo: ResumoSexoEnum;
    raca: string;
    pelagemId: string;
}