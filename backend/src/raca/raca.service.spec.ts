import { Test, TestingModule } from '@nestjs/testing';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { RacaService } from './raca.service';
import { Raca } from '../entities/raca.entity';
import { Equideo } from '../entities/equideo.entity';

describe('RacaService', () => {
  let service: RacaService;

  const mockRacaRepository = {
    create: jest.fn().mockImplementation((dto) => dto),
    save: jest.fn().mockImplementation((raca) => Promise.resolve({ ...raca })),
    find: jest.fn().mockResolvedValue([]),
    findOneBy: jest.fn(),
    softDelete: jest.fn().mockResolvedValue({ affected: 1 }),
  };

  const mockEquideoRepository = {
    find: jest.fn().mockResolvedValue([]),
    update: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RacaService,
        { provide: getRepositoryToken(Raca), useValue: mockRacaRepository },
        { provide: getRepositoryToken(Equideo), useValue: mockEquideoRepository },
      ],
    }).compile();

    service = module.get<RacaService>(RacaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should create a raça with a generated id', async () => {
    const result = await service.create({ nome: 'Crioulo' });

    expect(result.nome).toBe('Crioulo');
    expect(result.id).toHaveLength(36);
  });

  it('should reject a duplicated raça, ignoring case and accents', async () => {
    mockRacaRepository.find.mockResolvedValueOnce([{ id: '1', nome: 'Árabe' }]);

    await expect(service.create({ nome: 'arabe' })).rejects.toThrow(ConflictException);
    expect(mockRacaRepository.save).not.toHaveBeenCalled();
  });

  it('should list raças ordered by nome', async () => {
    const racas = [{ id: '1', nome: 'Árabe' }, { id: '2', nome: 'Crioulo' }];
    mockRacaRepository.find.mockResolvedValueOnce(racas);

    await expect(service.findAll()).resolves.toEqual(racas);
    expect(mockRacaRepository.find).toHaveBeenCalledWith({ order: { nome: 'ASC' } });
  });

  it('should work as autocomplete when q is sent', async () => {
    mockRacaRepository.find.mockResolvedValueOnce([
      { id: '1', nome: 'Árabe' },
      { id: '2', nome: 'Crioulo' },
      { id: '3', nome: 'Mangalarga Marchador' },
    ]);

    const result = await service.findAll({ q: 'ar' });

    expect(result.map((r) => r.nome)).toEqual(['Árabe', 'Mangalarga Marchador']);
  });

  describe('update', () => {
    it('should rename an existing raça', async () => {
      mockRacaRepository.findOneBy.mockResolvedValueOnce({ id: '1', nome: 'Mangalarga Marchadr' });
      mockRacaRepository.find.mockResolvedValueOnce([{ id: '1', nome: 'Mangalarga Marchadr' }]);

      const result = await service.update('1', { nome: 'Mangalarga Marchador' });

      expect(result).toEqual({ id: '1', nome: 'Mangalarga Marchador' });
    });

    it('should reject a nome already used by another raça', async () => {
      mockRacaRepository.findOneBy.mockResolvedValueOnce({ id: '1', nome: 'Crioulo' });
      mockRacaRepository.find.mockResolvedValueOnce([
        { id: '1', nome: 'Crioulo' },
        { id: '2', nome: 'Árabe' },
      ]);

      await expect(service.update('1', { nome: 'ARABE' })).rejects.toThrow(ConflictException);
      expect(mockRacaRepository.save).not.toHaveBeenCalled();
    });

    it('should return 404 when the raça does not exist', async () => {
      mockRacaRepository.findOneBy.mockResolvedValueOnce(null);

      await expect(service.update('x', { nome: 'Crioulo' })).rejects.toThrow(NotFoundException);
    });
  });

  describe('remove', () => {
    it('should soft delete the raça', async () => {
      mockRacaRepository.findOneBy.mockResolvedValueOnce({ id: '1', nome: 'Crioulo' });

      await service.remove('1');

      expect(mockRacaRepository.softDelete).toHaveBeenCalledWith({ id: '1' });
    });

    it('should return 404 when the raça does not exist', async () => {
      mockRacaRepository.findOneBy.mockResolvedValueOnce(null);

      await expect(service.remove('x')).rejects.toThrow(NotFoundException);
      expect(mockRacaRepository.softDelete).not.toHaveBeenCalled();
    });
  });

  describe('migração da raça em texto', () => {
    it('should do nothing when there is no equídeo to migrate', async () => {
      await service.onApplicationBootstrap();

      expect(mockRacaRepository.save).not.toHaveBeenCalled();
      expect(mockEquideoRepository.update).not.toHaveBeenCalled();
    });

    it('should create one raça per distinct text and link every equídeo to it', async () => {
      mockEquideoRepository.find.mockResolvedValueOnce([
        { id: 'e1', racaTexto: 'Crioulo' },
        { id: 'e2', racaTexto: ' crioulo ' },
        { id: 'e3', racaTexto: 'Árabe' },
      ]);

      await service.migrarRacasEmTexto();

      expect(mockRacaRepository.save).toHaveBeenCalledTimes(2);
      const [crioulo, arabe] = mockRacaRepository.save.mock.calls.map(([r]) => r);
      expect(crioulo.nome).toBe('Crioulo');
      expect(arabe.nome).toBe('Árabe');
      expect(mockEquideoRepository.update).toHaveBeenCalledWith({ id: 'e1' }, { racaId: crioulo.id });
      expect(mockEquideoRepository.update).toHaveBeenCalledWith({ id: 'e2' }, { racaId: crioulo.id });
      expect(mockEquideoRepository.update).toHaveBeenCalledWith({ id: 'e3' }, { racaId: arabe.id });
    });

    it('should reuse a raça that is already registered', async () => {
      mockEquideoRepository.find.mockResolvedValueOnce([{ id: 'e1', racaTexto: 'arabe' }]);
      mockRacaRepository.find.mockResolvedValueOnce([{ id: 'r1', nome: 'Árabe' }]);

      await service.migrarRacasEmTexto();

      expect(mockRacaRepository.save).not.toHaveBeenCalled();
      expect(mockEquideoRepository.update).toHaveBeenCalledWith({ id: 'e1' }, { racaId: 'r1' });
    });
  });
});
