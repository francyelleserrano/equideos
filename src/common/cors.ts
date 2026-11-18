import type { CorsOptions } from '@nestjs/common/interfaces/external/cors-options.interface';

// Sem CORS_ORIGINS, só o front rodando na máquina local (qualquer porta) é aceito
const LOCALHOST = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

// Lê CORS_ORIGINS (lista separada por vírgula) e devolve as origens que o front pode usar
export function origensPermitidas(corsOrigins?: string): (string | RegExp)[] {
    const origens = (corsOrigins ?? '')
        .split(',')
        .map((origem) => origem.trim().replace(/\/+$/, ''))
        .filter(Boolean);

    return origens.length > 0 ? origens : [LOCALHOST];
}

export function corsOptions(corsOrigins?: string): CorsOptions {
    return {
        origin: origensPermitidas(corsOrigins),
        methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization'],
        // O token vai no cabeçalho Authorization, não em cookie
        credentials: false,
        // O navegador reaproveita o preflight por 1 hora, evitando um OPTIONS antes de cada requisição
        maxAge: 3600,
    };
}
