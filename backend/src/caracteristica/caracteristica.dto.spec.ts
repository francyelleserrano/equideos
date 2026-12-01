import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CaracteristicaDto } from './caracteristica.dto';

async function erros(corpo: object): Promise<string[]> {
  const resultado = await validate(plainToInstance(CaracteristicaDto, corpo));
  return resultado.map((e) => e.property);
}

describe('CaracteristicaDto', () => {
  const valido = { nome: ' Estrela ', coordenadaX: 0, coordenadaY: 1 };

  it('should accept a valid body, including the edges 0 and 1', async () => {
    await expect(erros(valido)).resolves.toEqual([]);
    expect(plainToInstance(CaracteristicaDto, valido).nome).toBe('Estrela');
  });

  it('should reject coordinates outside 0 to 1', async () => {
    await expect(erros({ ...valido, coordenadaX: 1.2, coordenadaY: -0.1 })).resolves.toEqual(['coordenadaX', 'coordenadaY']);
  });

  it('should reject coordinates that are not numbers', async () => {
    await expect(erros({ ...valido, coordenadaX: '0.5' })).resolves.toEqual(['coordenadaX']);
  });

  it('should accept an optional descricao, trimming spaces', async () => {
    const corpo = { ...valido, descricao: '  Estrela pequena  ' };
    await expect(erros(corpo)).resolves.toEqual([]);
    expect(plainToInstance(CaracteristicaDto, corpo).descricao).toBe('Estrela pequena');
  });

  it('should reject a descricao that is not text', async () => {
    await expect(erros({ ...valido, descricao: 123 })).resolves.toEqual(['descricao']);
  });

  it('should reject an empty nome', async () => {
    await expect(erros({ ...valido, nome: '   ' })).resolves.toEqual(['nome']);
  });
});
