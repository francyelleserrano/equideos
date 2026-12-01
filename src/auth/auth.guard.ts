import { CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { Request } from 'express';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY } from './public.decorator';
import { PERFIS_KEY } from './perfis.decorator';
import { PERMITE_SENHA_PROVISORIA_KEY } from './senha-provisoria.decorator';
import { Perfil } from '../users/perfil.enum';
import { TokenPayload } from './auth.dto';

// Métodos que só consultam dados; os demais exigem perfil admin ou super admin
const METODOS_LEITURA = ['GET', 'HEAD'];
const PERFIS_ESCRITA = [Perfil.ADMIN, Perfil.SUPER_ADMIN];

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
    if (this.metadado<boolean>(IS_PUBLIC_KEY, context)) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const token = this.extractTokenFromHeader(request);

    if (!token) {
      throw new UnauthorizedException();
    }

    let payload: TokenPayload;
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

    if (payload.trocarSenha && !this.metadado<boolean>(PERMITE_SENHA_PROVISORIA_KEY, context)) {
      throw new ForbiddenException('Troque a senha provisória antes de continuar');
    }

    // Tokens sem perfil (emitidos antes dos perfis existirem) valem como "usuario"
    const perfil = payload.perfil ?? Perfil.USUARIO;

    const perfisDaRota = this.metadado<Perfil[]>(PERFIS_KEY, context);
    if (perfisDaRota) {
      if (!perfisDaRota.includes(perfil)) {
        throw new ForbiddenException('Seu perfil não tem acesso a esta operação');
      }
      return true;
    }

    if (!PERFIS_ESCRITA.includes(perfil) && !METODOS_LEITURA.includes(request.method)) {
      throw new ForbiddenException('Apenas administradores podem alterar dados');
    }

    return true;
  }

  private metadado<T>(chave: string, context: ExecutionContext): T | undefined {
    return this.reflector.getAllAndOverride<T>(chave, [
      context.getHandler(),
      context.getClass(),
    ]);
  }

  private extractTokenFromHeader(request: Request): string | undefined {
    const [type, token] = request.headers.authorization?.split(' ') ?? [];
    return type === 'Bearer' ? token : undefined;
  }
}
