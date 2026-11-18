import { CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { Request } from 'express';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY } from './public.decorator';
import { Perfil } from '../users/perfil.enum';

// Métodos que só consultam dados; os demais exigem perfil admin
const METODOS_LEITURA = ['GET', 'HEAD'];

@Injectable()
export class AuthGuard implements CanActivate {
  private jwtSecret: string;

  constructor(
    private readonly jwtService: JwtService, 
    private readonly configService: ConfigService,
    private readonly reflector: Reflector,
  ) {
    this.jwtSecret = this.configService.getOrThrow<string>('JWT_SECRET');
  }

  async canActivate(
    context: ExecutionContext,
  ): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const token = this.extractTokenFromHeader(request);

    if (!token) {
      throw new UnauthorizedException();
    }

    let payload: { sub: string; nome: string; perfil?: Perfil };
    try {
      payload = await this.jwtService.verifyAsync(
        token, {
          secret: this.jwtSecret
        }
      );
      request['user'] = payload;
    } catch (error) {
      console.error('AuthGuard JWT Verification Error:', error);
      throw new UnauthorizedException();
    }

    // Tokens sem perfil (emitidos antes dos perfis existirem) valem como "usuario"
    if (payload.perfil !== Perfil.ADMIN && !METODOS_LEITURA.includes(request.method)) {
      throw new ForbiddenException('Apenas administradores podem alterar dados');
    }

    return true;
  }

  private extractTokenFromHeader(request: Request): string | undefined {
    const [type, token] = request.headers.authorization?.split(' ') ?? [];
    return type === 'Bearer' ? token : undefined;
  }
}
