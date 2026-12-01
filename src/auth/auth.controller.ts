import { Controller, Post, Body, HttpCode, HttpStatus, Patch, Req } from '@nestjs/common';
import { AuthResponseDto, LoginDto, TokenPayload, TrocarSenhaDto } from './auth.dto';
import { AuthService } from './auth.service';
import { Public } from './public.decorator';
import { Perfis } from './perfis.decorator';
import { PermiteSenhaProvisoria } from './senha-provisoria.decorator';
import { Perfil } from '../users/perfil.enum';

@Controller('auth')
export class AuthController {

    constructor(private readonly authService: AuthService) {}

    @Public()
    @HttpCode(HttpStatus.OK)
    @Post('login')
    async signIn(@Body() dto: LoginDto): Promise<AuthResponseDto> {
        return await this.authService.signIn(dto.email, dto.senha);
    }

    // Qualquer pessoa logada troca a própria senha, inclusive com a senha provisória pendente
    @PermiteSenhaProvisoria()
    @Perfis(Perfil.USUARIO, Perfil.ADMIN, Perfil.SUPER_ADMIN)
    @Patch('senha')
    async trocarSenha(
        @Req() request: { user: TokenPayload },
        @Body() dto: TrocarSenhaDto,
    ): Promise<AuthResponseDto> {
        return await this.authService.trocarSenha(request.user.sub, dto.senhaAtual, dto.novaSenha);
    }
}
