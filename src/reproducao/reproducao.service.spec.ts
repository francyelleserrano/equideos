import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ReproducaoService } from './reproducao.service';
import { Reproducao, SituacaoReproducao, TipoCobertura } from '../entities/reproducao.entity';
import { Equideo } from '../entities/equideo.entity';
import { ReproducaoDto } from './reproducao.dto';

describe('ReproducaoService', () => {
  let service: ReproducaoService;

  const eguaId = '11111111-0000-4000-8000-000000000000';
  const garanhaoId = '22222222-0000-4000-8000-000000000000';
  const egua = { id: eguaId, nome: 'Estrela', sexo: 'F' };
  const garanhao = { id: garanhaoId, nome: 'Trovão', sexo: 'M' };

  // Última reprodução gravada: o service a busca de novo (com o garanhão) para devolver na resposta
  let salva: any;

  const mockReproducaoRepository = {
    create: jest.fn().mockImplementation((dto) => dto),
    save: jest.fn().mockImplementation((reproducao) => {
      salva = { ...reproducao };
      return Promise.resolve(salva);
    }),
    findOneOrFail: jest.fn().mockImplementation(() =>
      Promise.resolve({ ...salva, reprodutor: salva.reprodutorId === garanhaoId ? { ...garanhao } : null }),
    ),
    findOneBy: jest.fn(),
    find: jest.fn().mockResolvedValue([]),
    remove: jest.fn(),
  };

  const mockEquideoRepository = {
    findOneBy: jest.fn(),
  };

  const reproducao: ReproducaoDto = {
    tipoCobertura: TipoCobertura.MONTA_NATURAL,
    dataCobertura: '2026-01-10',
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ReproducaoService,
        {
          provide: getRepositoryToken(Reproducao),
          useValue: mockReproducaoRepository,
        },
        {
          provide: getRepositoryToken(Equideo),
          useValue: mockEquideoRepository,
        },
      ],
    }).compile();

    service = module.get<ReproducaoService>(ReproducaoService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should calculate the dataPrevistaParto as cobertura + 340 days', async () => {
      mockEquideoRepository.findOneBy.mockResolvedValueOnce(egua);
      mockReproducaoRepository.findOneBy.mockResolvedValueOnce(null);

      const result = await service.create(eguaId, reproducao);

      expect(result.dataPrevistaParto).toBe('2026-12-16');
      expect(result.situacao).toBe(SituacaoReproducao.EM_ANDAMENTO);
    });

    it('should keep the dataPrevistaParto sent by the veterinarian', async () => {
      mockEquideoRepository.findOneBy.mockResolvedValueOnce(egua);
      mockReproducaoRepository.findOneBy.mockResolvedValueOnce(null);

      const result = await service.create(eguaId, { ...reproducao, dataPrevistaParto: '2026-12-01' });

      expect(result.dataPrevistaParto).toBe('2026-12-01');
    });

    it('should link a reprodutor from the plantel and ignore the free-text name', async () => {
      mockEquideoRepository.findOneBy
        .mockResolvedValueOnce(egua)
        .mockResolvedValueOnce(garanhao);
      mockReproducaoRepository.findOneBy.mockResolvedValueOnce(null);

      const result = await service.create(eguaId, { ...reproducao, reprodutorId: garanhaoId, nomeReprodutor: 'Ignorado' });

      expect(result.reprodutorId).toBe(garanhaoId);
      // O nome não é gravado; a resposta traz o nome atual do resumo do garanhão
      expect(mockReproducaoRepository.save.mock.calls[0][0].nomeReprodutor).toBeNull();
      expect(result.nomeReprodutor).toBe(garanhao.nome);
    });

    it('should reject a male as the égua', async () => {
      mockEquideoRepository.findOneBy.mockResolvedValueOnce(garanhao);

      await expect(service.create(garanhaoId, reproducao)).rejects.toThrow('A reprodução precisa ser de uma fêmea');
      expect(mockReproducaoRepository.save).not.toHaveBeenCalled();
    });

    it('should reject a female as the reprodutor', async () => {
      mockEquideoRepository.findOneBy
        .mockResolvedValueOnce(egua)
        .mockResolvedValueOnce({ ...egua, id: garanhaoId });

      await expect(
        service.create(eguaId, { ...reproducao, reprodutorId: garanhaoId }),
      ).rejects.toThrow('O reprodutor precisa ser um macho');
    });

    it('should reject a cobertura in the future', async () => {
      mockEquideoRepository.findOneBy.mockResolvedValueOnce(egua);

      await expect(
        service.create(eguaId, { ...reproducao, dataCobertura: '2999-01-01' }),
      ).rejects.toThrow('A data da cobertura não pode ser no futuro');
    });

    it('should reject a parto before the cobertura', async () => {
      mockEquideoRepository.findOneBy.mockResolvedValueOnce(egua);

      await expect(
        service.create(eguaId, { ...reproducao, dataParto: '2025-12-01' }),
      ).rejects.toThrow('O parto não pode ser antes da cobertura');
    });

    it('should reject a second reprodução em andamento for the same égua', async () => {
      mockEquideoRepository.findOneBy.mockResolvedValueOnce(egua);
      mockReproducaoRepository.findOneBy.mockResolvedValueOnce({ id: 'outra', situacao: SituacaoReproducao.EM_ANDAMENTO });

      await expect(service.create(eguaId, reproducao)).rejects.toThrow('Esta égua já tem uma reprodução em andamento');
      expect(mockReproducaoRepository.save).not.toHaveBeenCalled();
    });
  });

  describe('situação', () => {
    it('should mark as concluída when the parto is registered', async () => {
      mockEquideoRepository.findOneBy.mockResolvedValueOnce(egua);

      const result = await service.create(eguaId, { ...reproducao, dataParto: '2026-10-30' });

      expect(result.situacao).toBe(SituacaoReproducao.CONCLUIDA);
    });

    it('should reject concluída without the data do parto', async () => {
      mockEquideoRepository.findOneBy.mockResolvedValueOnce(egua);

      await expect(
        service.create(eguaId, { ...reproducao, situacao: SituacaoReproducao.CONCLUIDA }),
      ).rejects.toThrow('Para concluir a reprodução, informe a data do parto');
    });
  });

  it('should not update a reprodução from another égua', async () => {
    mockReproducaoRepository.findOneBy.mockResolvedValueOnce(null);

    await expect(service.update(eguaId, 'de-outra-egua', reproducao)).rejects.toThrow(
      'Reprodução com id de-outra-egua não encontrada para este equídeo',
    );
    expect(mockReproducaoRepository.save).not.toHaveBeenCalled();
  });

  it('should list reproduções em andamento by the closest parto, without previsão last', async () => {
    mockReproducaoRepository.find.mockResolvedValueOnce([
      { id: 'sem-previsao', dataPrevistaParto: null },
      { id: 'dezembro', dataPrevistaParto: '2026-12-16' },
      { id: 'novembro', dataPrevistaParto: '2026-11-20' },
    ]);

    const result = await service.findEmAndamento();

    expect(result.map((r) => r.id)).toEqual(['novembro', 'dezembro', 'sem-previsao']);
  });

  describe('findByEquideo', () => {
    it('should show the current name of a reprodutor from the plantel', async () => {
      mockEquideoRepository.findOneBy.mockResolvedValueOnce(egua);
      mockReproducaoRepository.find.mockResolvedValueOnce([
        { id: 'r1', reprodutorId: garanhaoId, reprodutor: { ...garanhao, nome: 'Trovão II' }, nomeReprodutor: null },
        { id: 'r2', reprodutorId: null, reprodutor: null, nomeReprodutor: 'Garanhão de fora' },
      ]);

      const result = await service.findByEquideo(eguaId);

      expect(result.map((r) => r.nomeReprodutor)).toEqual(['Trovão II', 'Garanhão de fora']);
    });
  });
});
