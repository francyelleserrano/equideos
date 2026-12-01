import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Patch, Post } from '@nestjs/common';
import { UsersService } from './users.service';
import { AlterarPerfilDto, CriarUsuarioDto, RedefinirSenhaDto, UsuarioResponseDto } from './user.dto';
import { Perfis } from '../auth/perfis.decorator';
import { Perfil } from './perfil.enum';

// Gestão de contas: exclusiva do super admin
@Perfis(Perfil.SUPER_ADMIN)
@Controller('users')
export class UsersController {
    constructor(private readonly usersService: UsersService) {}

    @Post()
    async create(@Body() user: CriarUsuarioDto): Promise<UsuarioResponseDto> {
        return await this.usersService.create(user);
    }

    @Get()
    async findAll(): Promise<UsuarioResponseDto[]> {
        return await this.usersService.findAll();
    }

    @Patch(':id/perfil')
    async alterarPerfil(@Param('id') id: string, @Body() dto: AlterarPerfilDto): Promise<UsuarioResponseDto> {
        return await this.usersService.alterarPerfil(id, dto.perfil);
    }

    @Patch(':id/senha')
    async redefinirSenha(@Param('id') id: string, @Body() dto: RedefinirSenhaDto): Promise<UsuarioResponseDto> {
        return await this.usersService.redefinirSenha(id, dto.senha);
    }

    @Delete(':id')
    @HttpCode(HttpStatus.NO_CONTENT)
    async remove(@Param('id') id: string): Promise<void> {
        await this.usersService.remove(id);
    }
}
