import { Test, TestingModule } from '@nestjs/testing';
import { FichaSanitariaController } from './ficha-sanitaria.controller';
import { FichaSanitariaService } from './ficha-sanitaria.service';

describe('FichaSanitariaController', () => {
  let controller: FichaSanitariaController;

  const mockFichaSanitariaService = {
    findByEquideo: jest.fn(),
    update: jest.fn(),
    addAtendimento: jest.fn(),
    updateAtendimento: jest.fn(),
    removeAtendimento: jest.fn(),
    addVacinacao: jest.fn(),
    updateVacinacao: jest.fn(),
    removeVacinacao: jest.fn(),
    findVacinasPendentes: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [FichaSanitariaController],
      providers: [
        {
          provide: FichaSanitariaService,
          useValue: mockFichaSanitariaService,
        },
      ],
    }).compile();

    controller = module.get<FichaSanitariaController>(FichaSanitariaController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
