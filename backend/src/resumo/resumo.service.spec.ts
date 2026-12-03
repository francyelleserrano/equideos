import { Test, TestingModule } from '@nestjs/testing';
import { ResumoService } from './resumo.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Equideo } from '../entities/equideo.entity';
import { Foto } from '../entities/foto.entity';
import { Pelagem } from '../entities/pelagem.entity';
import { Raca } from '../entities/raca.entity';
import { Reproducao } from '../entities/reproducao.entity';
import { StorageService } from '../common/storage/storage.service';
import { FichaSanitariaService } from '../ficha-sanitaria/ficha-sanitaria.service';
import { ResumoDto, ResumoSexoEnum } from './resumo.dto';

describe('ResumoService', () => {
  let service: ResumoService;

  const mockEquideoRepository = {
    create: jest.fn().mockImplementation((dto) => dto),
    save: jest.fn().mockImplementation((equideo) => Promise.resolve({ ...equideo })),
    findOne: jest.fn(),
    findOneBy: jest.fn(),
    find: jest.fn().mockResolvedValue([]),
    remove: jest.fn(),
    update: jest.fn(),
  };

  const mockFotoRepository = {
    create: jest.fn().mockImplementation((dto) => dto),
    save: jest.fn().mockImplementation((fotos) => Promise.resolve(fotos)),
    findOneBy: jest.fn(),
    remove: jest.fn(),
  };

  const mockPelagemRepository = {
    findOneBy: jest.fn(),
  };

  const racaId = '7d1c2a3b-0000-4000-8000-000000000000';

  // Por padrão a raça existe; os testes de raça inexistente sobrescrevem com null
  const mockRacaRepository = {
    findOneBy: jest.fn(),
  };

  const mockReproducaoRepository = {
    update: jest.fn(),
  };

  const mockFichaSanitariaService = {
    criarParaEquideo: jest.fn(),
  };

  const mockStorageService = {
    saveFiles: jest.fn(),
    deleteFile: jest.fn(),
  };

  const resumo: ResumoDto = {
    nome: 'Trovão',
    sexo: ResumoSexoEnum.M,
    dataNascimento: '2020-03-15',
    racaId,
    pelagemId: '3f2b8c1e-0000-4000-8000-000000000000',
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    mockRacaRepository.findOneBy.mockResolvedValue({ id: racaId, nome: 'Mangalarga Marchador' });

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ResumoService,
        {
          provide: getRepositoryToken(Equideo),
          useValue: mockEquideoRepository,
        },
        {
          provide: getRepositoryToken(Foto),
          useValue: mockFotoRepository,
        },
        {
          provide: getRepositoryToken(Pelagem),
          useValue: mockPelagemRepository,
        },
        {
          provide: getRepositoryToken(Raca),
          useValue: mockRacaRepository,
        },
        {
          provide: getRepositoryToken(Reproducao),
          useValue: mockReproducaoRepository,
        },
        {
          provide: StorageService,
          useValue: mockStorageService,
        },
        {
          provide: FichaSanitariaService,
          useValue: mockFichaSanitariaService,
        },
      ],
    }).compile();

    service = module.get<ResumoService>(ResumoService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should create a resumo when the pelagem exists', async () => {
    mockPelagemRepository.findOneBy.mockResolvedValueOnce({ id: resumo.pelagemId, nome: 'Tordilho' });
    mockEquideoRepository.findOne.mockResolvedValueOnce({ ...resumo, id: 'novo-id' });

    await service.create({ ...resumo });

    expect(mockEquideoRepository.save).toHaveBeenCalled();
  });

  it('should save the dataNascimento on create', async () => {
    mockPelagemRepository.findOneBy.mockResolvedValueOnce({ id: resumo.pelagemId, nome: 'Tordilho' });
    mockEquideoRepository.findOne.mockResolvedValueOnce({ ...resumo, id: 'novo-id' });

    await service.create({ ...resumo });

    expect(mockEquideoRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({ dataNascimento: '2020-03-15' }),
    );
  });

  it('should create the ficha sanitária together with the resumo', async () => {
    mockPelagemRepository.findOneBy.mockResolvedValueOnce({ id: resumo.pelagemId, nome: 'Tordilho' });
    mockEquideoRepository.findOne.mockResolvedValueOnce({ ...resumo, id: 'novo-id' });

    const novo = { ...resumo };
    await service.create(novo);

    expect(mockFichaSanitariaService.criarParaEquideo).toHaveBeenCalledWith(novo.id);
  });

  it('should not create the ficha sanitária when the resumo is invalid', async () => {
    mockPelagemRepository.findOneBy.mockResolvedValueOnce(null);

    await expect(service.create({ ...resumo })).rejects.toThrow();
    expect(mockFichaSanitariaService.criarParaEquideo).not.toHaveBeenCalled();
  });

  it('should reject a dataNascimento in the future', async () => {
    await expect(service.create({ ...resumo, dataNascimento: '2999-01-01' })).rejects.toThrow(
      'A data de nascimento não pode ser no futuro',
    );
    expect(mockEquideoRepository.save).not.toHaveBeenCalled();
  });

  it('should reject a resumo with a nonexistent pelagem on create', async () => {
    mockPelagemRepository.findOneBy.mockResolvedValueOnce(null);

    await expect(service.create({ ...resumo })).rejects.toThrow(
      `Pelagem com id ${resumo.pelagemId} não encontrada`,
    );
    expect(mockEquideoRepository.save).not.toHaveBeenCalled();
  });

  it('should reject a resumo with a nonexistent pelagem on update', async () => {
    mockEquideoRepository.findOneBy.mockResolvedValueOnce({ ...resumo, id: 'existente', pelagemId: 'outra-pelagem' });
    mockPelagemRepository.findOneBy.mockResolvedValueOnce(null);

    await expect(service.update({ ...resumo, id: 'existente' })).rejects.toThrow(
      `Pelagem com id ${resumo.pelagemId} não encontrada`,
    );
    expect(mockEquideoRepository.save).not.toHaveBeenCalled();
  });

  it('should keep a soft deleted pelagem when it did not change on update', async () => {
    mockEquideoRepository.findOneBy.mockResolvedValueOnce({ ...resumo, id: 'existente' });
    mockEquideoRepository.findOne.mockResolvedValueOnce({ ...resumo, id: 'existente' });

    await service.update({ ...resumo, id: 'existente', nome: 'Novo nome' });

    expect(mockPelagemRepository.findOneBy).not.toHaveBeenCalled();
    expect(mockEquideoRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({ pelagemId: resumo.pelagemId, nome: 'Novo nome' }),
    );
  });

  it('should load the pelagem even when it was soft deleted', async () => {
    mockEquideoRepository.findOne.mockResolvedValueOnce({ ...resumo, id: 'existente' });

    await service.findById('existente');

    expect(mockEquideoRepository.findOne).toHaveBeenCalledWith(expect.objectContaining({ withDeleted: true }));
  });

  describe('filiação', () => {
    const paiId = '11111111-0000-4000-8000-000000000000';
    const maeId = '22222222-0000-4000-8000-000000000000';
    const pelagem = { id: resumo.pelagemId, nome: 'Tordilho' };

    it('should link pai and mae that exist in the plantel', async () => {
      mockPelagemRepository.findOneBy.mockResolvedValueOnce(pelagem);
      mockEquideoRepository.findOneBy
        .mockResolvedValueOnce({ id: paiId, sexo: 'M' })
        .mockResolvedValueOnce({ id: maeId, sexo: 'F' });
      mockEquideoRepository.findOne.mockResolvedValueOnce({ ...resumo, id: 'novo-id' });

      await service.create({ ...resumo, paiId, maeId, nomePai: 'Ignorado' });

      expect(mockEquideoRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({ paiId, maeId, nomePai: null }),
      );
    });

    it('should accept only the names when the parents are not in the plantel', async () => {
      mockPelagemRepository.findOneBy.mockResolvedValueOnce(pelagem);
      mockEquideoRepository.findOne.mockResolvedValueOnce({ ...resumo, id: 'novo-id' });

      await service.create({ ...resumo, nomePai: 'Relâmpago', nomeMae: 'Lua' });

      expect(mockEquideoRepository.findOneBy).not.toHaveBeenCalled();
      expect(mockEquideoRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({ nomePai: 'Relâmpago', nomeMae: 'Lua' }),
      );
    });

    it('should reject a nonexistent pai', async () => {
      mockPelagemRepository.findOneBy.mockResolvedValueOnce(pelagem);
      mockEquideoRepository.findOneBy.mockResolvedValueOnce(null);

      await expect(service.create({ ...resumo, paiId })).rejects.toThrow(
        `Pai com id ${paiId} não encontrado(a)`,
      );
      expect(mockEquideoRepository.save).not.toHaveBeenCalled();
    });

    it('should reject a female as pai', async () => {
      mockPelagemRepository.findOneBy.mockResolvedValueOnce(pelagem);
      mockEquideoRepository.findOneBy.mockResolvedValueOnce({ id: paiId, sexo: 'F' });

      await expect(service.create({ ...resumo, paiId })).rejects.toThrow('O pai precisa ser um macho');
    });

    it('should reject a male as mae', async () => {
      mockPelagemRepository.findOneBy.mockResolvedValueOnce(pelagem);
      mockEquideoRepository.findOneBy.mockResolvedValueOnce({ id: maeId, sexo: 'M' });

      await expect(service.create({ ...resumo, maeId })).rejects.toThrow('A mãe precisa ser uma fêmea');
    });

    it('should reject an equideo as its own pai on update', async () => {
      mockEquideoRepository.findOneBy.mockResolvedValueOnce({ ...resumo, id: paiId });
      mockPelagemRepository.findOneBy.mockResolvedValueOnce(pelagem);

      await expect(service.update({ ...resumo, id: paiId, paiId })).rejects.toThrow(
        'O equídeo não pode ser pai de si mesmo',
      );
      expect(mockEquideoRepository.save).not.toHaveBeenCalled();
    });

    it('should keep the parent name on the children when the parent is removed', async () => {
      mockEquideoRepository.findOne.mockResolvedValueOnce({ id: paiId, nome: 'Trovão', fotos: [] });

      await service.remove(paiId);

      expect(mockEquideoRepository.update).toHaveBeenCalledWith(
        { paiId },
        { paiId: null, nomePai: 'Trovão' },
      );
      expect(mockEquideoRepository.update).toHaveBeenCalledWith(
        { maeId: paiId },
        { maeId: null, nomeMae: 'Trovão' },
      );
      expect(mockReproducaoRepository.update).toHaveBeenCalledWith(
        { reprodutorId: paiId },
        { reprodutorId: null, nomeReprodutor: 'Trovão' },
      );
    });
  });

  describe('raça', () => {
    it('should save the racaId on create', async () => {
      mockPelagemRepository.findOneBy.mockResolvedValueOnce({ id: resumo.pelagemId, nome: 'Tordilho' });
      mockEquideoRepository.findOne.mockResolvedValueOnce({ ...resumo, id: 'novo-id' });

      await service.create({ ...resumo });

      expect(mockRacaRepository.findOneBy).toHaveBeenCalledWith({ id: racaId });
      expect(mockEquideoRepository.save).toHaveBeenCalledWith(expect.objectContaining({ racaId }));
    });

    it('should reject a nonexistent raça on create', async () => {
      mockPelagemRepository.findOneBy.mockResolvedValueOnce({ id: resumo.pelagemId, nome: 'Tordilho' });
      mockRacaRepository.findOneBy.mockResolvedValueOnce(null);

      await expect(service.create({ ...resumo })).rejects.toThrow('Raça com id');
      expect(mockEquideoRepository.save).not.toHaveBeenCalled();
    });

    it('should keep a raça that was soft deleted when updating', async () => {
      const id = '9a9a9a9a-0000-4000-8000-000000000000';
      mockEquideoRepository.findOneBy.mockResolvedValueOnce({ ...resumo, id });
      mockEquideoRepository.findOne.mockResolvedValueOnce({ ...resumo, id });

      await service.update({ ...resumo, id });

      expect(mockRacaRepository.findOneBy).not.toHaveBeenCalled();
      expect(mockEquideoRepository.save).toHaveBeenCalledWith(expect.objectContaining({ racaId }));
    });

    it('should filter by racaId and by part of the raça nome, ignoring accents', async () => {
      const equideos = [
        { id: '1', sexo: 'M', pelagemId: 'p', racaId: 'r1', raca: { id: 'r1', nome: 'Árabe' } },
        { id: '2', sexo: 'F', pelagemId: 'p', racaId: 'r2', raca: { id: 'r2', nome: 'Crioulo' } },
      ];
      mockEquideoRepository.find.mockResolvedValue(equideos);

      const porId = await service.findAll({ racaId: 'r2' } as any);
      const porNome = await service.findAll({ raca: 'arab' } as any);

      expect(porId.map((e) => e.id)).toEqual(['2']);
      expect(porNome.map((e) => e.id)).toEqual(['1']);
      mockEquideoRepository.find.mockResolvedValue([]);
    });
  });
});
