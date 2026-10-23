import { AuthGuard } from './auth.guard';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';

describe('AuthGuard', () => {
  it('should be defined', () => {
    const jwtService = new JwtService();
    const configService = new ConfigService({ JWT_SECRET: 'test-secret' });
    const reflector = new Reflector();
    expect(new AuthGuard(jwtService, configService, reflector)).toBeDefined();
  });
});
