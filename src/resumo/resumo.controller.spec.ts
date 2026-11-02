import { Test, TestingModule } from '@nestjs/testing';
import { ResumoController } from './resumo.controller';
import { ResumoService } from './resumo.service';
import { StorageService } from '../common/storage/storage.service';

describe('ResumoController', () => {
  let controller: ResumoController;

  const mockResumoService = {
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
      controllers: [ResumoController],
      providers: [
        {
          provide: ResumoService,
          useValue: mockResumoService,
        },
        {
          provide: StorageService,
          useValue: mockStorageService,
        },
      ],
    }).compile();

    controller = module.get<ResumoController>(ResumoController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
