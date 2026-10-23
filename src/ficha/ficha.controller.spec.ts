import { Test, TestingModule } from '@nestjs/testing';
import { FichaController } from './ficha.controller';
import { FichaService } from './ficha.service';
import { StorageService } from '../common/storage/storage.service';

describe('FichaController', () => {
  let controller: FichaController;

  const mockFichaService = {
    create: jest.fn(),
    findById: jest.fn(),
    findAll: jest.fn(),
    update: jest.fn(),
    addFotos: jest.fn(),
    removeFoto: jest.fn(),
    remove: jest.fn(),
  };

  const mockStorageService = {
    saveFiles: jest.fn().mockReturnValue(['/uploads/test.jpg']),
    deleteFile: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [FichaController],
      providers: [
        {
          provide: FichaService,
          useValue: mockFichaService,
        },
        {
          provide: StorageService,
          useValue: mockStorageService,
        },
      ],
    }).compile();

    controller = module.get<FichaController>(FichaController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
