import { IsNotEmpty, IsString, MaxLength, MinLength } from "class-validator";
import { Transform } from "class-transformer";

export class RacaDto {
    @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
    @IsNotEmpty()
    @IsString()
    @MinLength(3)
    @MaxLength(256)
    nome!: string;
}
