import { Test, TestingModule } from '@nestjs/testing';
import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { hashSync } from 'bcrypt';
import { AuthService } from './auth.service';
import { UsersService } from '../users/users.service';
import { Perfil } from '../users/perfil.enum';

describe('AuthService', () => {
  let service: AuthService;
  let jwtService: JwtService;

  const usuario = { id: 'u1', nome: 'maria', senha: hashSync('1234', 4), perfil: Perfil.ADMIN };

  const mockUsersService = {
    findByUserName: jest.fn(),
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

  it('should return a token with the id, nome and perfil of the user', async () => {
    mockUsersService.findByUserName.mockResolvedValueOnce(usuario);

    const result = await service.signIn('maria', '1234');

    expect(result.expiresIn).toBe(3600);
    expect(jwtService.verify(result.token)).toMatchObject({ sub: 'u1', nome: 'maria', perfil: Perfil.ADMIN });
  });

  it('should reject a wrong senha', async () => {
    mockUsersService.findByUserName.mockResolvedValueOnce(usuario);

    await expect(service.signIn('maria', 'errada')).rejects.toThrow(UnauthorizedException);
  });

  it('should reject an unknown user', async () => {
    mockUsersService.findByUserName.mockResolvedValueOnce(null);

    await expect(service.signIn('ninguem', '1234')).rejects.toThrow(UnauthorizedException);
  });
});
