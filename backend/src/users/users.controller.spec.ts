import { Test, TestingModule } from '@nestjs/testing';
import { Reflector } from '@nestjs/core';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';
import { Perfil } from './perfil.enum';
import { PERFIS_KEY } from '../auth/perfis.decorator';

describe('UsersController', () => {
  let controller: UsersController;

  const mockUsersService = {
    create: jest.fn(),
    findAll: jest.fn(),
    alterarPerfil: jest.fn(),
    redefinirSenha: jest.fn(),
    remove: jest.fn(),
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

  it('should be restricted to the super admin', () => {
    expect(new Reflector().get(PERFIS_KEY, UsersController)).toEqual([Perfil.SUPER_ADMIN]);
  });

  it('should pass the new user to the service', async () => {
    const dto = { nome: 'Leitor', email: 'leitor@x.com', senha: '1234', perfil: Perfil.USUARIO };

    await controller.create(dto);

    expect(mockUsersService.create).toHaveBeenCalledWith(dto);
  });

  it('should list the users', async () => {
    mockUsersService.findAll.mockResolvedValueOnce([]);

    await expect(controller.findAll()).resolves.toEqual([]);
  });

  it('should change the perfil', async () => {
    await controller.alterarPerfil('u1', { perfil: Perfil.ADMIN });

    expect(mockUsersService.alterarPerfil).toHaveBeenCalledWith('u1', Perfil.ADMIN);
  });

  it('should reset the senha', async () => {
    await controller.redefinirSenha('u1', { senha: 'provisoria' });

    expect(mockUsersService.redefinirSenha).toHaveBeenCalledWith('u1', 'provisoria');
  });

  it('should remove the user', async () => {
    await controller.remove('u1');

    expect(mockUsersService.remove).toHaveBeenCalledWith('u1');
  });
});
