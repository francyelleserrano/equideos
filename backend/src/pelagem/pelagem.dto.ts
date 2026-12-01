import { IsNotEmpty, IsString, MaxLength, MinLength } from "class-validator";
import { Transform } from "class-transformer";

export class PelagemDto {
    @Transform(({ value }) => {
        if (typeof value === 'string') {
            return value.trim();
        }
        return value;
    })
    @IsNotEmpty()
    @IsString()
    @MinLength(3)
    @MaxLength(256)
    nome!: string;
}
