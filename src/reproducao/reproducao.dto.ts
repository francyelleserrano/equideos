import { IsDateString, IsEnum, IsOptional, IsString, IsUUID, Matches, MaxLength } from "class-validator";
import { SituacaoReproducao, TipoCobertura } from "../entities/reproducao.entity";

const FORMATO_DATA = /^\d{4}-\d{2}-\d{2}$/;

export class ReproducaoDto {
    @IsOptional()
    @IsUUID()
    reprodutorId?: string | null;

    @IsOptional()
    @IsString()
    @MaxLength(256)
    nomeReprodutor?: string | null;

    @IsEnum(TipoCobertura, { message: 'O tipo de cobertura deve ser "Monta natural" ou "Inseminação artificial"' })
    tipoCobertura!: TipoCobertura;

    @IsOptional()
    @Matches(FORMATO_DATA, { message: 'A data da cobertura deve estar no formato AAAA-MM-DD' })
    @IsDateString({ strict: true }, { message: 'A data da cobertura não é uma data válida' })
    dataCobertura?: string | null;

    @IsOptional()
    @Matches(FORMATO_DATA, { message: 'A data de confirmação da prenhez deve estar no formato AAAA-MM-DD' })
    @IsDateString({ strict: true }, { message: 'A data de confirmação da prenhez não é uma data válida' })
    dataConfirmacaoPrenhez?: string | null;

    @IsOptional()
    @Matches(FORMATO_DATA, { message: 'A data prevista do parto deve estar no formato AAAA-MM-DD' })
    @IsDateString({ strict: true }, { message: 'A data prevista do parto não é uma data válida' })
    dataPrevistaParto?: string | null;

    @IsOptional()
    @Matches(FORMATO_DATA, { message: 'A data do parto deve estar no formato AAAA-MM-DD' })
    @IsDateString({ strict: true }, { message: 'A data do parto não é uma data válida' })
    dataParto?: string | null;

    @IsOptional()
    @IsEnum(SituacaoReproducao, { message: 'A situação deve ser "Em andamento", "Concluída" ou "Interrompida"' })
    situacao?: SituacaoReproducao;
}
