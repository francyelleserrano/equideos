import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { HttpException } from '@nestjs/common';
import { CaracteristicaService } from './caracteristica.service';
import { Caracteristica, VistaCaracteristica } from '../entities/caracteristica.entity';
import { Equideo } from '../entities/equideo.entity';
import { CaracteristicaDto } from './caracteristica.dto';

describe('CaracteristicaService', () => {
  let service: CaracteristicaService;

  const equideoId = '11111111-0000-4000-8000-000000000000';
  const equideo = { id: equideoId, nome: 'Estrela' };

  const mockCaracteristicaRepository = {
    create: jest.fn().mockImplementation((dto) => dto),
    save: jest.fn().mockImplementation((c) => Promise.resolve({ ...c })),
    findOneBy: jest.fn(),
    find: jest.fn().mockResolvedValue([]),
    remove: jest.fn(),
  };

  const mockEquideoRepository = {
    findOneBy: jest.fn(),
  };

  const caracteristica: CaracteristicaDto = {
    nome: 'Estrela',
    vista: VistaCaracteristica.FRENTE,
    coordenadaX: 0.42,
    coordenadaY: 0.18,
    imagem: '/simbolos/estrela.svg',
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CaracteristicaService,
        { provide: getRepositoryToken(Caracteristica), useValue: mockCaracteristicaRepository },
        { provide: getRepositoryToken(Equideo), useValue: mockEquideoRepository },
      ],
    }).compile();

    service = module.get<CaracteristicaService>(CaracteristicaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should save the símbolo with its position, using the nome as alt when missing', async () => {
      mockEquideoRepository.findOneBy.mockResolvedValueOnce(equideo);

      const result = await service.create(equideoId, caracteristica);

      expect(result).toMatchObject({
        equideoId,
        nome: 'Estrela',
        vista: VistaCaracteristica.FRENTE,
        coordenadaX: 0.42,
        coordenadaY: 0.18,
        imagem: '/simbolos/estrela.svg',
        alt: 'Estrela',
      });
      expect(result.id).toHaveLength(36);
    });

    it('should keep the alt when sent and store a missing imagem as null', async () => {
      mockEquideoRepository.findOneBy.mockResolvedValueOnce(equideo);

      const result = await service.create(equideoId, { ...caracteristica, imagem: undefined, alt: 'Estrela na testa' });

      expect(result.alt).toBe('Estrela na testa');
      expect(result.imagem).toBeNull();
    });

    it('should reject a nonexistent equídeo', async () => {
      mockEquideoRepository.findOneBy.mockResolvedValueOnce(null);

      await expect(service.create(equideoId, caracteristica)).rejects.toThrow(
        `Equídeo com id ${equideoId} não encontrado`,
      );
      expect(mockCaracteristicaRepository.save).not.toHaveBeenCalled();
    });
  });

  describe('update', () => {
    it('should move a símbolo of the equídeo', async () => {
      mockEquideoRepository.findOneBy.mockResolvedValueOnce(equideo);
      mockCaracteristicaRepository.findOneBy.mockResolvedValueOnce({ id: 'c1', equideoId });

      const result = await service.update(equideoId, 'c1', { ...caracteristica, coordenadaX: 0.5, coordenadaY: 0.6 });

      expect(mockCaracteristicaRepository.findOneBy).toHaveBeenCalledWith({ id: 'c1', equideoId });
      expect(result).toMatchObject({ id: 'c1', coordenadaX: 0.5, coordenadaY: 0.6 });
    });

    it('should not update a característica from another equídeo', async () => {
      mockEquideoRepository.findOneBy.mockResolvedValueOnce(equideo);
      mockCaracteristicaRepository.findOneBy.mockResolvedValueOnce(null);

      const promise = service.update(equideoId, 'de-outro', caracteristica);

      await expect(promise).rejects.toThrow(HttpException);
      await expect(promise).rejects.toThrow('Característica com id de-outro não encontrada para este equídeo');
      expect(mockCaracteristicaRepository.save).not.toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('should remove a característica of the equídeo', async () => {
      const salva = { id: 'c1', equideoId };
      mockCaracteristicaRepository.findOneBy.mockResolvedValueOnce(salva);

      await service.remove(equideoId, 'c1');

      expect(mockCaracteristicaRepository.remove).toHaveBeenCalledWith(salva);
    });

    it('should not remove a característica from another equídeo', async () => {
      mockCaracteristicaRepository.findOneBy.mockResolvedValueOnce(null);

      await expect(service.remove(equideoId, 'de-outro')).rejects.toThrow(HttpException);
      expect(mockCaracteristicaRepository.remove).not.toHaveBeenCalled();
    });
  });

  describe('findByEquideo', () => {
    it('should list every característica of the equídeo', async () => {
      mockEquideoRepository.findOneBy.mockResolvedValueOnce(equideo);

      await service.findByEquideo(equideoId);

      expect(mockCaracteristicaRepository.find).toHaveBeenCalledWith({
        where: { equideoId },
        order: { vista: 'ASC', nome: 'ASC' },
      });
    });

    it('should filter by vista', async () => {
      mockEquideoRepository.findOneBy.mockResolvedValueOnce(equideo);

      await service.findByEquideo(equideoId, VistaCaracteristica.ESQUERDA);

      expect(mockCaracteristicaRepository.find).toHaveBeenCalledWith({
        where: { equideoId, vista: VistaCaracteristica.ESQUERDA },
        order: { vista: 'ASC', nome: 'ASC' },
      });
    });

    it('should reject a nonexistent equídeo', async () => {
      mockEquideoRepository.findOneBy.mockResolvedValueOnce(null);

      await expect(service.findByEquideo(equideoId)).rejects.toThrow(HttpException);
    });
  });
});
