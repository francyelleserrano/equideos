import { Test, TestingModule } from '@nestjs/testing';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

describe('AuthController', () => {
  let controller: AuthController;

  const mockAuthService = {
    signIn: jest.fn(),
    trocarSenha: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [{ provide: AuthService, useValue: mockAuthService }],
    }).compile();

    controller = module.get<AuthController>(AuthController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should pass email and senha to the service and return the token', async () => {
    const resposta = { token: 'abc', expiresIn: 3600, trocarSenha: true };
    mockAuthService.signIn.mockResolvedValueOnce(resposta);

    await expect(controller.signIn({ email: 'maria@x.com', senha: '1234' })).resolves.toEqual(resposta);
    expect(mockAuthService.signIn).toHaveBeenCalledWith('maria@x.com', '1234');
  });

  it('should change the senha of the logged user', async () => {
    const resposta = { token: 'novo', expiresIn: 3600, trocarSenha: false };
    mockAuthService.trocarSenha.mockResolvedValueOnce(resposta);

    const request = { user: { sub: 'u1', nome: 'maria' } };
    await expect(
      controller.trocarSenha(request, { senhaAtual: '1234', novaSenha: 'nova-senha' }),
    ).resolves.toEqual(resposta);
    expect(mockAuthService.trocarSenha).toHaveBeenCalledWith('u1', '1234', 'nova-senha');
  });
});
