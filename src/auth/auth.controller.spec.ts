import { Test, TestingModule } from '@nestjs/testing';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

describe('AuthController', () => {
  let controller: AuthController;

  const mockAuthService = {
    signIn: jest.fn(),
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

  it('should pass nome and senha to the service and return the token', async () => {
    const resposta = { token: 'abc', expiresIn: 3600 };
    mockAuthService.signIn.mockResolvedValueOnce(resposta);

    await expect(controller.signIn('maria', '1234')).resolves.toEqual(resposta);
    expect(mockAuthService.signIn).toHaveBeenCalledWith('maria', '1234');
  });
});
