import { ConflictException, ForbiddenException, Injectable, Logger, NotFoundException, OnApplicationBootstrap } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CriarUsuarioDto, UsuarioResponseDto } from './user.dto';
import {v4 as uuid} from 'uuid';
import { hashSync as bcryptHashSync } from 'bcrypt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Usuario } from './entities/usuario.entity';
import { Perfil } from './perfil.enum';

export function normalizarEmail(email: string): string {
    return email.trim().toLowerCase();
}

@Injectable()
export class UsersService implements OnApplicationBootstrap {
    private readonly logger = new Logger(UsersService.name);

    constructor(
        @InjectRepository(Usuario)
        private readonly usuarioRepository: Repository<Usuario>,
        private readonly configService: ConfigService,
    ) {}

    // Em um banco sem super admin, cria a conta a partir de SUPER_ADMIN_NOME, SUPER_ADMIN_EMAIL e SUPER_ADMIN_SENHA.
    // A senha do .env é provisória e precisa ser trocada no primeiro acesso.
    async onApplicationBootstrap() {
        const nome = this.configService.get<string>('SUPER_ADMIN_NOME');
        const email = this.configService.get<string>('SUPER_ADMIN_EMAIL');
        const senha = this.configService.get<string>('SUPER_ADMIN_SENHA');

        if (!nome || !email || !senha) {
            return;
        }

        const existeSuperAdmin = await this.usuarioRepository.existsBy({ perfil: Perfil.SUPER_ADMIN });
        if (existeSuperAdmin) {
            return;
        }

        await this.salvarNovo(nome, email, senha, Perfil.SUPER_ADMIN);
        this.logger.log(`Super admin "${normalizarEmail(email)}" criado a partir do .env`);
    }

    async create(novo: CriarUsuarioDto): Promise<UsuarioResponseDto> {
        return this.salvarNovo(novo.nome, novo.email, novo.senha, novo.perfil ?? Perfil.USUARIO);
    }

    async findAll(): Promise<UsuarioResponseDto[]> {
        const usuarios = await this.usuarioRepository.find({ order: { nome: 'ASC' } });
        return usuarios.map(toResponse);
    }

    async findByEmail(email: string): Promise<Usuario | null> {
        return await this.usuarioRepository.findOneBy({ email: normalizarEmail(email) });
    }

    async findById(id: string): Promise<Usuario | null> {
        return await this.usuarioRepository.findOneBy({ id });
    }

    async alterarPerfil(id: string, perfil: Perfil): Promise<UsuarioResponseDto> {
        const usuario = await this.buscarContaGerenciavel(id);
        usuario.perfil = perfil;
        return toResponse(await this.usuarioRepository.save(usuario));
    }

    // Define uma nova senha provisória; a pessoa precisa trocá-la no próximo acesso
    async redefinirSenha(id: string, senha: string): Promise<UsuarioResponseDto> {
        const usuario = await this.buscarContaGerenciavel(id);
        usuario.senha = bcryptHashSync(senha, 10);
        usuario.trocarSenha = true;
        return toResponse(await this.usuarioRepository.save(usuario));
    }

    async remove(id: string): Promise<void> {
        const usuario = await this.buscarContaGerenciavel(id);
        await this.usuarioRepository.remove(usuario);
    }

    // Troca feita pela própria pessoa: a senha passa a ser definitiva
    async definirSenhaPropria(usuario: Usuario, novaSenha: string): Promise<Usuario> {
        usuario.senha = bcryptHashSync(novaSenha, 10);
        usuario.trocarSenha = false;
        return await this.usuarioRepository.save(usuario);
    }

    private async salvarNovo(nome: string, email: string, senha: string, perfil: Perfil): Promise<UsuarioResponseDto> {
        const emailNormalizado = normalizarEmail(email);

        if (await this.usuarioRepository.existsBy({ email: emailNormalizado })) {
            throw new ConflictException('Já existe uma conta com este email');
        }

        const usuario = this.usuarioRepository.create({
            id: uuid(),
            nome,
            email: emailNormalizado,
            senha: bcryptHashSync(senha, 10),
            perfil,
            trocarSenha: true,
        });

        return toResponse(await this.usuarioRepository.save(usuario));
    }

    // A conta do super admin não pode ser alterada nem removida pela gestão de contas
    private async buscarContaGerenciavel(id: string): Promise<Usuario> {
        const usuario = await this.findById(id);

        if (!usuario) {
            throw new NotFoundException('Usuário não encontrado');
        }
        if (usuario.perfil === Perfil.SUPER_ADMIN) {
            throw new ForbiddenException('A conta do super admin não pode ser alterada ou removida');
        }

        return usuario;
    }
}

function toResponse(usuario: Usuario): UsuarioResponseDto {
    return {
        id: usuario.id,
        nome: usuario.nome,
        email: usuario.email,
        perfil: usuario.perfil,
        trocarSenha: usuario.trocarSenha,
    };
}
