import { Test, TestingModule } from '@nestjs/testing';
import { FichaSanitariaController } from './ficha-sanitaria.controller';
import { FichaSanitariaService } from './ficha-sanitaria.service';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY } from '../auth/public.decorator';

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

  it('should require a token on every route', () => {
    const reflector = new Reflector();
    const metodos = Object.getOwnPropertyNames(FichaSanitariaController.prototype).filter((m) => m !== 'constructor');

    for (const metodo of metodos) {
      expect(reflector.get(IS_PUBLIC_KEY, FichaSanitariaController.prototype[metodo])).toBeUndefined();
    }
  });
});
