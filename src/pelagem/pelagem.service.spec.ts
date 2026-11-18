import { Test, TestingModule } from '@nestjs/testing';
import { ConflictException } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { PelagemService } from './pelagem.service';
import { Pelagem } from '../entities/pelagem.entity';

describe('PelagemService', () => {
  let service: PelagemService;

  const mockPelagemRepository = {
    create: jest.fn().mockImplementation((dto) => dto),
    save: jest.fn().mockImplementation((pelagem) => Promise.resolve({ ...pelagem })),
    find: jest.fn().mockResolvedValue([]),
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
});
