import { Test, TestingModule } from '@nestjs/testing';
import { PelagemController } from './pelagem.controller';
import { PelagemService } from './pelagem.service';

describe('PelagemController', () => {
  let controller: PelagemController;

  const mockPelagemService = {
    create: jest.fn(),
    findAll: jest.fn(),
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
});
