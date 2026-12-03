import { Test, TestingModule } from '@nestjs/testing';
import { RacaController } from './raca.controller';
import { RacaService } from './raca.service';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY } from '../auth/public.decorator';

describe('RacaController', () => {
  let controller: RacaController;

  const mockRacaService = {
    create: jest.fn(),
    findAll: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [RacaController],
      providers: [
        {
          provide: RacaService,
          useValue: mockRacaService,
        },
      ],
    }).compile();

    controller = module.get<RacaController>(RacaController);
  });

  it('deveria ser definida', () => {
    expect(controller).toBeDefined();
  });

  it('deveria exigir token em todas as rotas', () => {
    const reflector = new Reflector();
    const metodos = Object.getOwnPropertyNames(RacaController.prototype).filter((m) => m !== 'constructor');

    for (const metodo of metodos) {
      expect(reflector.get(IS_PUBLIC_KEY, RacaController.prototype[metodo])).toBeUndefined();
    }
  });
});
