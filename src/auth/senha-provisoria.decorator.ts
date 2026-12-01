import { SetMetadata } from '@nestjs/common';

export const PERMITE_SENHA_PROVISORIA_KEY = 'permiteSenhaProvisoria';
// Rota acessível mesmo enquanto a troca da senha provisória estiver pendente
export const PermiteSenhaProvisoria = () => SetMetadata(PERMITE_SENHA_PROVISORIA_KEY, true);
