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
    signIn(
        @Body('nome') nome: string,
        @Body('senha') senha: string
    ): AuthResponseDto {
        return this.authService.signIn(nome, senha);
    }
}
