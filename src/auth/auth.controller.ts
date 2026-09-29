import { Controller, Post, Body, HttpCode, HttpStatus } from '@nestjs/common';
import { AuthResponseDto } from './auth.dto';
import { AuthService } from './auth.service';
import { Public } from './public.decorator';

@Controller('auth')
export class AuthController {

    constructor(private readonly authService: AuthService) {}

    @Public()
    @HttpCode(HttpStatus.OK)
    @Post('login')
    async signIn(
        @Body('nome') nome: string,
        @Body('senha') senha: string
    ): Promise<AuthResponseDto> {
        return await this.authService.signIn(nome, senha);
    }
}
