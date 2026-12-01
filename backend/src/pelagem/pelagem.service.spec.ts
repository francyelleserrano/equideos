import { Test, TestingModule } from '@nestjs/testing';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { PelagemService } from './pelagem.service';
import { Pelagem } from '../entities/pelagem.entity';

describe('PelagemService', () => {
  let service: PelagemService;

  const mockPelagemRepository = {
    create: jest.fn().mockImplementation((dto) => dto),
    save: jest.fn().mockImplementation((pelagem) => Promise.resolve({ ...pelagem })),
    find: jest.fn().mockResolvedValue([]),
    findOneBy: jest.fn(),
    softDelete: jest.fn().mockResolvedValue({ affected: 1 }),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PelagemService,
        {
          provide: getRepositoryToken(Pelagem),
          useValue: mockPelagemRepository,
        },
      ],
    }).compile();

    service = module.get<PelagemService>(PelagemService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should create a pelagem with a generated id', async () => {
    const result = await service.create({ nome: 'Tordilho' });

    expect(result.nome).toBe('Tordilho');
    expect(result.id).toBeDefined();
    expect(mockPelagemRepository.save).toHaveBeenCalled();
  });

  it('should reject a duplicated pelagem, ignoring case', async () => {
    mockPelagemRepository.find.mockResolvedValueOnce([{ id: '1', nome: 'Tordilho' }]);

    await expect(service.create({ nome: 'tordilho' })).rejects.toThrow(ConflictException);
    expect(mockPelagemRepository.save).not.toHaveBeenCalled();
  });

  it('should list pelagens ordered by nome', async () => {
    const pelagens = [{ id: '1', nome: 'Alazão' }, { id: '2', nome: 'Baio' }];
    mockPelagemRepository.find.mockResolvedValueOnce(pelagens);

    await expect(service.findAll()).resolves.toEqual(pelagens);
    expect(mockPelagemRepository.find).toHaveBeenCalledWith({ order: { nome: 'ASC' } });
  });

  describe('autocomplete', () => {
    const pelagens = [
      { id: '1', nome: 'Alazão' },
      { id: '2', nome: 'Baio' },
      { id: '3', nome: 'Castanho' },
      { id: '4', nome: 'Tordilho' },
      { id: '5', nome: 'Zaino' },
    ];

    beforeEach(() => {
      mockPelagemRepository.find.mockResolvedValueOnce(pelagens);
    });

    it('should match ignoring case and accents', async () => {
      await expect(service.findAll({ q: 'ALAZAO' })).resolves.toEqual([{ id: '1', nome: 'Alazão' }]);
    });

    it('should put the pelagens that start with the term first', async () => {
      const result = await service.findAll({ q: 'a' });

      expect(result.map((p) => p.nome)).toEqual(['Alazão', 'Baio', 'Castanho', 'Zaino']);
    });

    it('should respect the limite', async () => {
      await expect(service.findAll({ q: 'o', limite: 2 })).resolves.toHaveLength(2);
    });

    it('should return every pelagem when there is no term', async () => {
      await expect(service.findAll({})).resolves.toEqual(pelagens);
    });
  });

  describe('update', () => {
    it('should rename an existing pelagem', async () => {
      mockPelagemRepository.findOneBy.mockResolvedValueOnce({ id: '1', nome: 'Tordilio' });
      mockPelagemRepository.find.mockResolvedValueOnce([{ id: '1', nome: 'Tordilio' }]);

      const result = await service.update('1', { nome: 'Tordilho' });

      expect(result).toEqual({ id: '1', nome: 'Tordilho' });
      expect(mockPelagemRepository.save).toHaveBeenCalledWith({ id: '1', nome: 'Tordilho' });
    });

    it('should allow changing only the case of its own nome', async () => {
      mockPelagemRepository.findOneBy.mockResolvedValueOnce({ id: '1', nome: 'tordilho' });
      mockPelagemRepository.find.mockResolvedValueOnce([{ id: '1', nome: 'tordilho' }]);

      await expect(service.update('1', { nome: 'Tordilho' })).resolves.toEqual({ id: '1', nome: 'Tordilho' });
    });

    it('should reject a nome already used by another pelagem, ignoring case', async () => {
      mockPelagemRepository.findOneBy.mockResolvedValueOnce({ id: '1', nome: 'Tordilio' });
      mockPelagemRepository.find.mockResolvedValueOnce([
        { id: '1', nome: 'Tordilio' },
        { id: '2', nome: 'Baio' },
      ]);

      await expect(service.update('1', { nome: 'baio' })).rejects.toThrow(ConflictException);
      expect(mockPelagemRepository.save).not.toHaveBeenCalled();
    });

    it('should return 404 when the pelagem does not exist', async () => {
      mockPelagemRepository.findOneBy.mockResolvedValueOnce(null);

      await expect(service.update('x', { nome: 'Baio' })).rejects.toThrow(NotFoundException);
      expect(mockPelagemRepository.save).not.toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('should soft delete the pelagem', async () => {
      mockPelagemRepository.findOneBy.mockResolvedValueOnce({ id: '1', nome: 'Baio' });

      await service.remove('1');

      expect(mockPelagemRepository.softDelete).toHaveBeenCalledWith({ id: '1' });
    });

    it('should return 404 when the pelagem does not exist', async () => {
      mockPelagemRepository.findOneBy.mockResolvedValueOnce(null);

      await expect(service.remove('x')).rejects.toThrow(NotFoundException);
      expect(mockPelagemRepository.softDelete).not.toHaveBeenCalled();
    });
  });
});
