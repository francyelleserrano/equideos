import { Test, TestingModule } from '@nestjs/testing';
import { Reflector } from '@nestjs/core';
import { CaracteristicaController } from './caracteristica.controller';
import { CaracteristicaService } from './caracteristica.service';
import { IS_PUBLIC_KEY } from '../auth/public.decorator';
import { VistaCaracteristica } from '../entities/caracteristica.entity';

describe('CaracteristicaController', () => {
  let controller: CaracteristicaController;

  const mockCaracteristicaService = {
    findByEquideo: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [CaracteristicaController],
      providers: [{ provide: CaracteristicaService, useValue: mockCaracteristicaService }],
    }).compile();

    controller = module.get<CaracteristicaController>(CaracteristicaController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should require a token on every route', () => {
    const reflector = new Reflector();
    const metodos = Object.getOwnPropertyNames(CaracteristicaController.prototype).filter((m) => m !== 'constructor');

    for (const metodo of metodos) {
      expect(reflector.get(IS_PUBLIC_KEY, CaracteristicaController.prototype[metodo])).toBeUndefined();
    }
  });

  it('should pass the vista filter to the service', async () => {
    await controller.findByEquideo('e1', { vista: VistaCaracteristica.DIREITA });

    expect(mockCaracteristicaService.findByEquideo).toHaveBeenCalledWith('e1', VistaCaracteristica.DIREITA);
  });
});
