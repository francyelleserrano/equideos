import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ConfigService } from '@nestjs/config';
import { ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { compareSync, hashSync } from 'bcrypt';
import { UsersService } from './users.service';
import { Usuario } from './entities/usuario.entity';
import { Perfil } from './perfil.enum';

describe('UsersService', () => {
  const mockUsuarioRepository = {
    create: jest.fn().mockImplementation((dto) => dto),
    save: jest.fn().mockImplementation((usuario) => Promise.resolve(usuario)),
    find: jest.fn(),
    findOneBy: jest.fn(),
    existsBy: jest.fn(),
    remove: jest.fn(),
  };

  async function criarService(env: Record<string, string> = {}): Promise<UsersService> {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: getRepositoryToken(Usuario), useValue: mockUsuarioRepository },
        { provide: ConfigService, useValue: new ConfigService(env) },
      ],
    }).compile();

    return module.get<UsersService>(UsersService);
  }

  function usuarioSalvo() {
    return mockUsuarioRepository.save.mock.calls[0][0];
  }

  function conta(perfil: Perfil): Usuario {
    return { id: 'u1', nome: 'Maria', email: 'maria@x.com', senha: hashSync('1234', 4), perfil, trocarSenha: false };
  }

  const novo = { nome: 'Maria', email: '  Maria@X.com ', senha: '1234' };

  beforeEach(() => {
    jest.clearAllMocks();
    mockUsuarioRepository.existsBy.mockResolvedValue(false);
  });

  it('should be defined', async () => {
    expect(await criarService()).toBeDefined();
  });

  describe('create', () => {
    it('should store a hash instead of the senha', async () => {
      const service = await criarService();

      await service.create({ ...novo });

      expect(usuarioSalvo().senha).not.toBe('1234');
      expect(compareSync('1234', usuarioSalvo().senha)).toBe(true);
      expect(usuarioSalvo().id).toHaveLength(36);
    });

    it('should normalize the email and require a senha change', async () => {
      const service = await criarService();

      await service.create({ ...novo });

      expect(usuarioSalvo()).toMatchObject({ nome: 'Maria', email: 'maria@x.com', trocarSenha: true });
    });

    it('should create a usuario when no perfil is sent', async () => {
      const service = await criarService();

      await service.create({ ...novo });

      expect(usuarioSalvo().perfil).toBe(Perfil.USUARIO);
    });

    it('should keep the perfil admin when sent', async () => {
      const service = await criarService();

      await service.create({ ...novo, perfil: Perfil.ADMIN });

      expect(usuarioSalvo().perfil).toBe(Perfil.ADMIN);
    });

    it('should not return the senha', async () => {
      const service = await criarService();

      const result = await service.create({ ...novo });

      expect(result).not.toHaveProperty('senha');
    });

    it('should reject a repeated email with 409', async () => {
      mockUsuarioRepository.existsBy.mockResolvedValueOnce(true);
      const service = await criarService();

      await expect(service.create({ ...novo })).rejects.toThrow(ConflictException);
      expect(mockUsuarioRepository.save).not.toHaveBeenCalled();
    });
  });

  describe('findAll', () => {
    it('should list the users by nome, without the senha', async () => {
      mockUsuarioRepository.find.mockResolvedValueOnce([conta(Perfil.ADMIN)]);
      const service = await criarService();

      const result = await service.findAll();

      expect(mockUsuarioRepository.find).toHaveBeenCalledWith({ order: { nome: 'ASC' } });
      expect(result).toEqual([
        { id: 'u1', nome: 'Maria', email: 'maria@x.com', perfil: Perfil.ADMIN, trocarSenha: false },
      ]);
    });
  });

  describe('findByEmail', () => {
    it('should search by the normalized email', async () => {
      const service = await criarService();

      await service.findByEmail(' Maria@X.com');

      expect(mockUsuarioRepository.findOneBy).toHaveBeenCalledWith({ email: 'maria@x.com' });
    });
  });

  describe('gestão de contas', () => {
    it('should change the perfil', async () => {
      mockUsuarioRepository.findOneBy.mockResolvedValueOnce(conta(Perfil.USUARIO));
      const service = await criarService();

      await service.alterarPerfil('u1', Perfil.ADMIN);

      expect(usuarioSalvo().perfil).toBe(Perfil.ADMIN);
    });

    it('should reset the senha as provisória', async () => {
      mockUsuarioRepository.findOneBy.mockResolvedValueOnce(conta(Perfil.USUARIO));
      const service = await criarService();

      await service.redefinirSenha('u1', 'provisoria');

      expect(compareSync('provisoria', usuarioSalvo().senha)).toBe(true);
      expect(usuarioSalvo().trocarSenha).toBe(true);
    });

    it('should remove the account', async () => {
      const usuario = conta(Perfil.USUARIO);
      mockUsuarioRepository.findOneBy.mockResolvedValueOnce(usuario);
      const service = await criarService();

      await service.remove('u1');

      expect(mockUsuarioRepository.remove).toHaveBeenCalledWith(usuario);
    });

    it('should answer 404 for an unknown id', async () => {
      mockUsuarioRepository.findOneBy.mockResolvedValue(null);
      const service = await criarService();

      await expect(service.remove('x')).rejects.toThrow(NotFoundException);
      await expect(service.alterarPerfil('x', Perfil.ADMIN)).rejects.toThrow(NotFoundException);
      await expect(service.redefinirSenha('x', '1234')).rejects.toThrow(NotFoundException);
    });

    it('should protect the super admin account', async () => {
      mockUsuarioRepository.findOneBy.mockResolvedValue(conta(Perfil.SUPER_ADMIN));
      const service = await criarService();

      await expect(service.remove('u1')).rejects.toThrow(ForbiddenException);
      await expect(service.alterarPerfil('u1', Perfil.USUARIO)).rejects.toThrow(ForbiddenException);
      await expect(service.redefinirSenha('u1', '1234')).rejects.toThrow(ForbiddenException);
      expect(mockUsuarioRepository.save).not.toHaveBeenCalled();
      expect(mockUsuarioRepository.remove).not.toHaveBeenCalled();
    });
  });

  describe('definirSenhaPropria', () => {
    it('should save the new senha as definitiva', async () => {
      const service = await criarService();
      const usuario = { ...conta(Perfil.USUARIO), trocarSenha: true };

      await service.definirSenhaPropria(usuario, 'nova-senha');

      expect(compareSync('nova-senha', usuarioSalvo().senha)).toBe(true);
      expect(usuarioSalvo().trocarSenha).toBe(false);
    });
  });

  describe('onApplicationBootstrap', () => {
    const env = { SUPER_ADMIN_NOME: 'Cliente', SUPER_ADMIN_EMAIL: 'Cliente@X.com', SUPER_ADMIN_SENHA: 'segredo123' };

    it('should create the super admin from the .env with a provisória senha', async () => {
      const service = await criarService(env);

      await service.onApplicationBootstrap();

      expect(mockUsuarioRepository.existsBy).toHaveBeenCalledWith({ perfil: Perfil.SUPER_ADMIN });
      expect(usuarioSalvo()).toMatchObject({
        nome: 'Cliente', email: 'cliente@x.com', perfil: Perfil.SUPER_ADMIN, trocarSenha: true,
      });
      expect(compareSync('segredo123', usuarioSalvo().senha)).toBe(true);
    });

    it('should not create another super admin when one already exists', async () => {
      mockUsuarioRepository.existsBy.mockResolvedValueOnce(true);
      const service = await criarService(env);

      await service.onApplicationBootstrap();

      expect(mockUsuarioRepository.save).not.toHaveBeenCalled();
    });

    it('should do nothing without all the SUPER_ADMIN_* variables', async () => {
      const service = await criarService({ SUPER_ADMIN_NOME: 'Cliente', SUPER_ADMIN_SENHA: 'segredo123' });

      await service.onApplicationBootstrap();

      expect(mockUsuarioRepository.existsBy).not.toHaveBeenCalled();
      expect(mockUsuarioRepository.save).not.toHaveBeenCalled();
    });
  });
});
