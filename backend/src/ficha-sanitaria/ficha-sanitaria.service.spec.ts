import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { FichaSanitariaService } from './ficha-sanitaria.service';
import { FichaSanitaria } from '../entities/ficha-sanitaria.entity';
import { Atendimento } from '../entities/atendimento.entity';
import { Vacinacao } from '../entities/vacinacao.entity';
import { AtendimentoDto, VacinacaoDto } from './ficha-sanitaria.dto';

describe('FichaSanitariaService', () => {
  let service: FichaSanitariaService;

  const equideoId = '11111111-0000-4000-8000-000000000000';
  const fichaId = '22222222-0000-4000-8000-000000000000';
  const ficha = { id: fichaId, equideoId, observacoesGerais: null };

  const mockFichaSanitariaRepository = {
    create: jest.fn().mockImplementation((dto) => dto),
    save: jest.fn().mockImplementation((ficha) => Promise.resolve({ ...ficha })),
    findOne: jest.fn(),
    findOneBy: jest.fn(),
    update: jest.fn(),
  };

  const mockAtendimentoRepository = {
    create: jest.fn().mockImplementation((dto) => dto),
    save: jest.fn().mockImplementation((atendimento) => Promise.resolve({ ...atendimento })),
    findOneBy: jest.fn(),
    remove: jest.fn(),
  };

  const mockVacinacaoRepository = {
    create: jest.fn().mockImplementation((dto) => dto),
    save: jest.fn().mockImplementation((vacinacao) => Promise.resolve({ ...vacinacao })),
    findOneBy: jest.fn(),
    find: jest.fn().mockResolvedValue([]),
    remove: jest.fn(),
  };

  const atendimento: AtendimentoDto = {
    dataAtendimento: '2026-10-20',
    veterinario: 'Dra. Ana',
    motivo: 'Claudicação no membro anterior esquerdo',
  };

  const vacinacao: VacinacaoDto = {
    nomeVacina: 'V8',
    dataAplicacao: '2026-10-01',
    proximaDose: '2027-10-01',
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FichaSanitariaService,
        {
          provide: getRepositoryToken(FichaSanitaria),
          useValue: mockFichaSanitariaRepository,
        },
        {
          provide: getRepositoryToken(Atendimento),
          useValue: mockAtendimentoRepository,
        },
        {
          provide: getRepositoryToken(Vacinacao),
          useValue: mockVacinacaoRepository,
        },
      ],
    }).compile();

    service = module.get<FichaSanitariaService>(FichaSanitariaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should create an empty ficha sanitária for a new equideo', async () => {
    const result = await service.criarParaEquideo(equideoId);

    expect(result.equideoId).toBe(equideoId);
    expect(result.observacoesGerais).toBeNull();
    expect(result.id).toBeDefined();
  });

  it('should return 404 when the equideo has no ficha sanitária', async () => {
    mockFichaSanitariaRepository.findOne.mockResolvedValueOnce(null);

    await expect(service.findByEquideo(equideoId)).rejects.toThrow(
      `Ficha sanitária do equídeo com id ${equideoId} não encontrada`,
    );
  });

  describe('atendimentos', () => {
    it('should add an atendimento to the ficha of the equideo', async () => {
      mockFichaSanitariaRepository.findOneBy.mockResolvedValueOnce(ficha);

      await service.addAtendimento(equideoId, atendimento);

      expect(mockAtendimentoRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({ fichaSanitariaId: fichaId, diagnostico: null }),
      );
    });

    it('should reject an atendimento in the future', async () => {
      await expect(
        service.addAtendimento(equideoId, { ...atendimento, dataAtendimento: '2999-01-01' }),
      ).rejects.toThrow('A data do atendimento não pode ser no futuro');
      expect(mockAtendimentoRepository.save).not.toHaveBeenCalled();
    });

    it('should not remove an atendimento from another equideo', async () => {
      mockFichaSanitariaRepository.findOneBy.mockResolvedValueOnce(ficha);
      mockAtendimentoRepository.findOneBy.mockResolvedValueOnce(null);

      await expect(service.removeAtendimento(equideoId, 'outro')).rejects.toThrow(
        'Atendimento com id outro não encontrado para este equídeo',
      );
      expect(mockAtendimentoRepository.remove).not.toHaveBeenCalled();
    });
  });

  describe('vacinações', () => {
    it('should add a vacinação to the ficha of the equideo', async () => {
      mockFichaSanitariaRepository.findOneBy.mockResolvedValueOnce(ficha);

      await service.addVacinacao(equideoId, vacinacao);

      expect(mockVacinacaoRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({ fichaSanitariaId: fichaId, nomeVacina: 'V8', lote: null }),
      );
    });

    it('should reject a próxima dose before the aplicação', async () => {
      await expect(
        service.addVacinacao(equideoId, { ...vacinacao, proximaDose: '2026-09-01' }),
      ).rejects.toThrow('A próxima dose precisa ser depois da data de aplicação');
      expect(mockVacinacaoRepository.save).not.toHaveBeenCalled();
    });
  });

  describe('vacinas pendentes', () => {
    const trovao = { id: 'trovao', nome: 'Trovão' };
    const estrela = { id: 'estrela', nome: 'Estrela' };

    const aplicada = (id: string, equideo: { id: string; nome: string }, nomeVacina: string, dataAplicacao: string, proximaDose: string | null) => ({
      id,
      nomeVacina,
      dataAplicacao,
      proximaDose,
      fichaSanitariaId: `ficha-${equideo.id}`,
      fichaSanitaria: { equideo },
    });

    beforeEach(() => {
      jest.useFakeTimers().setSystemTime(new Date('2026-11-02T12:00:00'));
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it('should list due and overdue doses, considering only the latest aplicação', async () => {
      // O repositório devolve ordenado por dataAplicacao DESC
      mockVacinacaoRepository.find.mockResolvedValueOnce([
        aplicada('raiva-nova', trovao, 'Raiva', '2026-01-05', '2027-01-05'),
        aplicada('v8', trovao, 'V8', '2025-11-10', '2026-11-10'),
        aplicada('influenza', estrela, 'Influenza', '2025-10-01', '2026-10-01'),
        aplicada('vermifugo', estrela, 'Vermífugo', '2025-06-01', null),
        aplicada('raiva-antiga', trovao, 'raiva', '2025-01-01', '2026-01-01'),
      ]);

      const result = await service.findVacinasPendentes(30);

      expect(result.map((v) => v.id)).toEqual(['influenza', 'v8']);
      expect(result[0]).toEqual(expect.objectContaining({ atrasada: true, equideo: estrela }));
      expect(result[1]).toEqual(expect.objectContaining({ atrasada: false, equideo: trovao }));
    });
  });
});
