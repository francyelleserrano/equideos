import { Test, TestingModule } from '@nestjs/testing';
import { PelagemController } from './pelagem.controller';
import { PelagemService } from './pelagem.service';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY } from '../auth/public.decorator';

describe('PelagemController', () => {
  let controller: PelagemController;

  const mockPelagemService = {
    create: jest.fn(),
    findAll: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [PelagemController],
      providers: [
        {
          provide: PelagemService,
          useValue: mockPelagemService,
        },
      ],
    }).compile();

    controller = module.get<PelagemController>(PelagemController);
  });

  it('deveria ser definida', () => {
    expect(controller).toBeDefined();
  });

  it('deveria exigir token em todas as rotas', () => {
    const reflector = new Reflector();
    const metodos = Object.getOwnPropertyNames(PelagemController.prototype).filter((m) => m !== 'constructor');

    for (const metodo of metodos) {
      expect(reflector.get(IS_PUBLIC_KEY, PelagemController.prototype[metodo])).toBeUndefined();
    }
  });
});
