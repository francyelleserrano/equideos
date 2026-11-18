import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ConfigService } from '@nestjs/config';
import { compareSync } from 'bcrypt';
import { UsersService } from './users.service';
import { Usuario } from './entities/usuario.entity';
import { Perfil } from './perfil.enum';

describe('UsersService', () => {
  const mockUsuarioRepository = {
    create: jest.fn().mockImplementation((dto) => dto),
    save: jest.fn().mockImplementation((usuario) => Promise.resolve(usuario)),
    findOneBy: jest.fn(),
    existsBy: jest.fn(),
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

  beforeEach(() => jest.clearAllMocks());

  it('should be defined', async () => {
    expect(await criarService()).toBeDefined();
  });

  describe('create', () => {
    it('should store a hash instead of the senha', async () => {
      const service = await criarService();

      await service.create({ id: '', nome: 'maria', senha: '1234' });

      expect(usuarioSalvo().senha).not.toBe('1234');
      expect(compareSync('1234', usuarioSalvo().senha)).toBe(true);
      expect(usuarioSalvo().id).toHaveLength(36);
    });

    it('should create a usuario when no perfil is sent', async () => {
      const service = await criarService();

      await service.create({ id: '', nome: 'maria', senha: '1234' });

      expect(usuarioSalvo().perfil).toBe(Perfil.USUARIO);
    });

    it('should keep the perfil admin when sent', async () => {
      const service = await criarService();

      await service.create({ id: '', nome: 'chefe', senha: '1234', perfil: Perfil.ADMIN });

      expect(usuarioSalvo().perfil).toBe(Perfil.ADMIN);
    });
  });

  describe('onApplicationBootstrap', () => {
    const env = { ADMIN_NOME: 'chefe', ADMIN_SENHA: 'segredo123' };

    it('should create the first admin from the .env', async () => {
      mockUsuarioRepository.existsBy.mockResolvedValueOnce(false);
      const service = await criarService(env);

      await service.onApplicationBootstrap();

      expect(mockUsuarioRepository.existsBy).toHaveBeenCalledWith({ perfil: Perfil.ADMIN });
      expect(usuarioSalvo()).toMatchObject({ nome: 'chefe', perfil: Perfil.ADMIN });
      expect(compareSync('segredo123', usuarioSalvo().senha)).toBe(true);
    });

    it('should not create another admin when one already exists', async () => {
      mockUsuarioRepository.existsBy.mockResolvedValueOnce(true);
      const service = await criarService(env);

      await service.onApplicationBootstrap();

      expect(mockUsuarioRepository.save).not.toHaveBeenCalled();
    });

    it('should do nothing without ADMIN_NOME and ADMIN_SENHA', async () => {
      const service = await criarService();

      await service.onApplicationBootstrap();

      expect(mockUsuarioRepository.existsBy).not.toHaveBeenCalled();
      expect(mockUsuarioRepository.save).not.toHaveBeenCalled();
    });
  });
});
