import { SetMetadata } from '@nestjs/common';
import { Perfil } from '../users/perfil.enum';

export const PERFIS_KEY = 'perfis';
// Restringe a rota aos perfis listados, qualquer que seja o método HTTP
export const Perfis = (...perfis: Perfil[]) => SetMetadata(PERFIS_KEY, perfis);
