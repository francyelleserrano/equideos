import { IsNotEmpty, IsNumber, IsOptional, IsString, Max, MaxLength, Min } from "class-validator";
import { Transform } from "class-transformer";

const semEspacos = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

function coordenada(eixo: 'x' | 'y') {
    const medida = eixo === 'x' ? 'largura' : 'altura';
    return `A coordenada ${eixo} deve estar entre 0 e 1 (fração da ${medida} do desenho)`;
}

export class CaracteristicaDto {
    @Transform(semEspacos)
    @IsString()
    @IsNotEmpty({ message: 'Informe o nome da característica' })
    @MaxLength(256)
    nome!: string;

    // Descrição livre da característica; texto vazio é salvo como null
    @IsOptional()
    @Transform(semEspacos)
    @IsString()
    descricao?: string | null;

    @IsNumber({}, { message: coordenada('x') })
    @Min(0, { message: coordenada('x') })
    @Max(1, { message: coordenada('x') })
    coordenadaX!: number;

    @IsNumber({}, { message: coordenada('y') })
    @Min(0, { message: coordenada('y') })
    @Max(1, { message: coordenada('y') })
    coordenadaY!: number;

    // Caminho ou URL da imagem do símbolo, que fica no front
    @IsOptional()
    @IsString()
    @MaxLength(512)
    imagem?: string | null;

    // Texto alternativo da imagem; se não vier, usa o nome
    @IsOptional()
    @Transform(semEspacos)
    @IsString()
    alt?: string;
}
