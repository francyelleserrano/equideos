import { Test, TestingModule } from '@nestjs/testing';
import { ReproducaoController } from './reproducao.controller';
import { ReproducaoService } from './reproducao.service';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY } from '../auth/public.decorator';

describe('ReproducaoController', () => {
  let controller: ReproducaoController;

  const mockReproducaoService = {
    findEmAndamento: jest.fn(),
    findByEquideo: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ReproducaoController],
      providers: [
        {
          provide: ReproducaoService,
          useValue: mockReproducaoService,
        },
      ],
    }).compile();

    controller = module.get<ReproducaoController>(ReproducaoController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should require a token on every route', () => {
    const reflector = new Reflector();
    const metodos = Object.getOwnPropertyNames(ReproducaoController.prototype).filter((m) => m !== 'constructor');

    for (const metodo of metodos) {
      expect(reflector.get(IS_PUBLIC_KEY, ReproducaoController.prototype[metodo])).toBeUndefined();
    }
  });
});
