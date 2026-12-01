import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { hashSync } from 'bcrypt';
import { AuthService } from './auth.service';
import { UsersService } from '../users/users.service';
import { Perfil } from '../users/perfil.enum';

describe('AuthService', () => {
  let service: AuthService;
  let jwtService: JwtService;

  function usuario(trocarSenha = false) {
    return { id: 'u1', nome: 'Maria', email: 'maria@x.com', senha: hashSync('1234', 4), perfil: Perfil.ADMIN, trocarSenha };
  }

  const mockUsersService = {
    findByEmail: jest.fn(),
    findById: jest.fn(),
    definirSenhaPropria: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    jwtService = new JwtService({ secret: 'test-secret' });

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: mockUsersService },
        { provide: JwtService, useValue: jwtService },
        { provide: ConfigService, useValue: new ConfigService({ JWT_SECRET: 'test-secret', JWT_EXPIRATION_TIME: 3600 }) },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('signIn', () => {
    it('should return a token with id, email, nome, perfil and trocarSenha', async () => {
      mockUsersService.findByEmail.mockResolvedValueOnce(usuario(true));

      const result = await service.signIn('maria@x.com', '1234');

      expect(mockUsersService.findByEmail).toHaveBeenCalledWith('maria@x.com');
      expect(result).toMatchObject({ expiresIn: 3600, trocarSenha: true });
      expect(jwtService.verify(result.token)).toMatchObject({
        sub: 'u1', email: 'maria@x.com', nome: 'Maria', perfil: Perfil.ADMIN, trocarSenha: true,
      });
    });

    it('should reject a wrong senha', async () => {
      mockUsersService.findByEmail.mockResolvedValueOnce(usuario());

      await expect(service.signIn('maria@x.com', 'errada')).rejects.toThrow(UnauthorizedException);
    });

    it('should reject an unknown email', async () => {
      mockUsersService.findByEmail.mockResolvedValueOnce(null);

      await expect(service.signIn('ninguem@x.com', '1234')).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('trocarSenha', () => {
    it('should save the new senha and return a token without the pending change', async () => {
      const atual = usuario(true);
      mockUsersService.findById.mockResolvedValueOnce(atual);
      mockUsersService.definirSenhaPropria.mockResolvedValueOnce({ ...atual, trocarSenha: false });

      const result = await service.trocarSenha('u1', '1234', 'nova-senha');

      expect(mockUsersService.definirSenhaPropria).toHaveBeenCalledWith(atual, 'nova-senha');
      expect(result.trocarSenha).toBe(false);
      expect(jwtService.verify(result.token)).toMatchObject({ sub: 'u1', trocarSenha: false });
    });

    it('should reject a wrong senha atual', async () => {
      mockUsersService.findById.mockResolvedValueOnce(usuario(true));

      await expect(service.trocarSenha('u1', 'errada', 'nova-senha')).rejects.toThrow(UnauthorizedException);
      expect(mockUsersService.definirSenhaPropria).not.toHaveBeenCalled();
    });

    it('should reject a new senha equal to the current one', async () => {
      mockUsersService.findById.mockResolvedValueOnce(usuario(true));

      await expect(service.trocarSenha('u1', '1234', '1234')).rejects.toThrow(BadRequestException);
    });

    it('should reject a removed account', async () => {
      mockUsersService.findById.mockResolvedValueOnce(null);

      await expect(service.trocarSenha('u1', '1234', 'nova-senha')).rejects.toThrow(UnauthorizedException);
    });
  });
});
