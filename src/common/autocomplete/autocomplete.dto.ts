import { Transform, Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class AutocompleteParameters {
    @IsOptional()
    @IsString()
    @MaxLength(256)
    @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
    q?: string;

    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    @Max(50)
    limite?: number;
}
