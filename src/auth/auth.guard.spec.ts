import { AuthGuard } from './auth.guard';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { ExecutionContext, ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { Perfil } from '../users/perfil.enum';

describe('AuthGuard', () => {
  let jwtService: JwtService;
  let reflector: Reflector;
  let guard: AuthGuard;

  beforeEach(() => {
    jwtService = new JwtService();
    reflector = new Reflector();
    guard = new AuthGuard(jwtService, new ConfigService({ JWT_SECRET: 'test-secret' }), reflector);
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => jest.restoreAllMocks());

  function contexto(method: string, authorization?: string): ExecutionContext {
    const request = { method, headers: { authorization } };
    return {
      getHandler: () => function handler() {},
      getClass: () => class Controller {},
      switchToHttp: () => ({ getRequest: () => request }),
    } as unknown as ExecutionContext;
  }

  function logadoComo(perfil?: Perfil) {
    jest.spyOn(jwtService, 'verifyAsync').mockResolvedValue({ sub: '1', nome: 'x', perfil });
  }

  it('libera rotas públicas sem token', async () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(true);

    await expect(guard.canActivate(contexto('POST'))).resolves.toBe(true);
  });

  it('recusa requisição sem token com 401', async () => {
    await expect(guard.canActivate(contexto('GET'))).rejects.toThrow(UnauthorizedException);
  });

  it('recusa token inválido com 401', async () => {
    jest.spyOn(jwtService, 'verifyAsync').mockRejectedValue(new Error('invalid'));

    await expect(guard.canActivate(contexto('GET', 'Bearer abc'))).rejects.toThrow(UnauthorizedException);
  });

  it('permite que o usuario consulte (GET)', async () => {
    logadoComo(Perfil.USUARIO);

    await expect(guard.canActivate(contexto('GET', 'Bearer abc'))).resolves.toBe(true);
  });

  it.each(['POST', 'PUT', 'PATCH', 'DELETE'])('recusa %s do usuario com 403', async (method) => {
    logadoComo(Perfil.USUARIO);

    await expect(guard.canActivate(contexto(method, 'Bearer abc'))).rejects.toThrow(ForbiddenException);
  });

  it('trata token sem perfil como usuario', async () => {
    logadoComo(undefined);

    await expect(guard.canActivate(contexto('POST', 'Bearer abc'))).rejects.toThrow(ForbiddenException);
  });

  it.each(['GET', 'POST', 'PUT', 'DELETE'])('permite %s do admin', async (method) => {
    logadoComo(Perfil.ADMIN);

    await expect(guard.canActivate(contexto(method, 'Bearer abc'))).resolves.toBe(true);
  });
});
