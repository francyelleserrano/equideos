import { IsDateString, IsInt, IsNotEmpty, IsOptional, IsString, Matches, MaxLength, Min, MinLength } from "class-validator";
import { Type } from "class-transformer";

const FORMATO_DATA = /^\d{4}-\d{2}-\d{2}$/;

export class FichaSanitariaDto {
    @IsOptional()
    @IsString()
    observacoesGerais?: string | null;
}

export class AtendimentoDto {
    @Matches(FORMATO_DATA, { message: 'A data do atendimento deve estar no formato AAAA-MM-DD' })
    @IsDateString({ strict: true }, { message: 'A data do atendimento não é uma data válida' })
    dataAtendimento!: string;

    @IsString()
    @MinLength(3)
    @MaxLength(256)
    veterinario!: string;

    @IsNotEmpty()
    @IsString()
    motivo!: string;

    @IsOptional()
    @IsString()
    diagnostico?: string | null;

    @IsOptional()
    @IsString()
    observacoes?: string | null;
}

export class VacinacaoDto {
    @IsNotEmpty()
    @IsString()
    @MaxLength(256)
    nomeVacina!: string;

    @Matches(FORMATO_DATA, { message: 'A data de aplicação deve estar no formato AAAA-MM-DD' })
    @IsDateString({ strict: true }, { message: 'A data de aplicação não é uma data válida' })
    dataAplicacao!: string;

    @IsOptional()
    @IsString()
    @MaxLength(100)
    dose?: string | null;

    @IsOptional()
    @IsString()
    @MaxLength(100)
    lote?: string | null;

    @IsOptional()
    @Matches(FORMATO_DATA, { message: 'A data da próxima dose deve estar no formato AAAA-MM-DD' })
    @IsDateString({ strict: true }, { message: 'A data da próxima dose não é uma data válida' })
    proximaDose?: string | null;
}

export class VacinasPendentesParameters {
    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(0, { message: 'A quantidade de dias não pode ser negativa' })
    dias?: number;
}
