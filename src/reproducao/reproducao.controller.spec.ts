import { Test, TestingModule } from '@nestjs/testing';
import { ReproducaoController } from './reproducao.controller';
import { ReproducaoService } from './reproducao.service';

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
});
