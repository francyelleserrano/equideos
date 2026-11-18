import { Test, TestingModule } from '@nestjs/testing';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';
import { Perfil } from './perfil.enum';

describe('UsersController', () => {
  let controller: UsersController;

  const mockUsersService = {
    create: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [UsersController],
      providers: [{ provide: UsersService, useValue: mockUsersService }],
    }).compile();

    controller = module.get<UsersController>(UsersController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should pass the new user to the service', async () => {
    const dto = { id: '', nome: 'leitor', senha: '1234', perfil: Perfil.USUARIO };

    await controller.create(dto);

    expect(mockUsersService.create).toHaveBeenCalledWith(dto);
  });
});
