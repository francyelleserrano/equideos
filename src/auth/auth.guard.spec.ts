import { AuthGuard } from './auth.guard';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { ExecutionContext, ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { Perfil } from '../users/perfil.enum';
import { IS_PUBLIC_KEY } from './public.decorator';
import { PERFIS_KEY } from './perfis.decorator';
import { PERMITE_SENHA_PROVISORIA_KEY } from './senha-provisoria.decorator';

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

  function comMetadados(metadados: Record<string, unknown>) {
    jest.spyOn(reflector, 'getAllAndOverride').mockImplementation((chave: string) => metadados[chave]);
  }

  function logadoComo(perfil?: Perfil, trocarSenha = false) {
    jest.spyOn(jwtService, 'verifyAsync').mockResolvedValue({ sub: '1', nome: 'x', perfil, trocarSenha });
  }

  it('libera rotas públicas sem token', async () => {
    comMetadados({ [IS_PUBLIC_KEY]: true });

    await expect(guard.canActivate(contexto('POST'))).resolves.toBe(true);
  });

  it('recusa requisição sem token com 401', async () => {
    await expect(guard.canActivate(contexto('GET'))).rejects.toThrow(UnauthorizedException);
  });

  it('recusa token inválido com 401', async () => {
    jest.spyOn(jwtService, 'verifyAsync').mockRejectedValue(new Error('invalid'));

    await expect(guard.canActivate(contexto('GET', 'Bearer abc'))).rejects.toThrow(UnauthorizedException);
  });

  describe('regra padrão (sem @Perfis)', () => {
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

    it.each(['GET', 'POST', 'PUT', 'DELETE'])('permite %s do super admin', async (method) => {
      logadoComo(Perfil.SUPER_ADMIN);

      await expect(guard.canActivate(contexto(method, 'Bearer abc'))).resolves.toBe(true);
    });
  });

  describe('rotas com @Perfis', () => {
    beforeEach(() => comMetadados({ [PERFIS_KEY]: [Perfil.SUPER_ADMIN] }));

    it.each([Perfil.ADMIN, Perfil.USUARIO])('recusa %s em rota exclusiva do super admin', async (perfil) => {
      logadoComo(perfil);

      await expect(guard.canActivate(contexto('GET', 'Bearer abc'))).rejects.toThrow(ForbiddenException);
    });

    it('permite o super admin', async () => {
      logadoComo(Perfil.SUPER_ADMIN);

      await expect(guard.canActivate(contexto('POST', 'Bearer abc'))).resolves.toBe(true);
    });

    it('permite escrita do usuario quando a rota o inclui', async () => {
      comMetadados({ [PERFIS_KEY]: [Perfil.USUARIO, Perfil.ADMIN] });
      logadoComo(Perfil.USUARIO);

      await expect(guard.canActivate(contexto('PATCH', 'Bearer abc'))).resolves.toBe(true);
    });
  });

  describe('senha provisória', () => {
    it('recusa qualquer rota comum enquanto a troca estiver pendente', async () => {
      logadoComo(Perfil.SUPER_ADMIN, true);

      await expect(guard.canActivate(contexto('GET', 'Bearer abc'))).rejects.toThrow(ForbiddenException);
    });

    it('permite a rota marcada com @PermiteSenhaProvisoria', async () => {
      comMetadados({ [PERMITE_SENHA_PROVISORIA_KEY]: true });
      logadoComo(Perfil.USUARIO, true);

      await expect(guard.canActivate(contexto('GET', 'Bearer abc'))).resolves.toBe(true);
    });
  });
});
