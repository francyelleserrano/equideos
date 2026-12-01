export enum Perfil {
    SUPER_ADMIN = 'super_admin',
    ADMIN = 'admin',
    USUARIO = 'usuario',
}

// Perfis que o super admin pode atribuir pela API (não há como criar outro super admin)
export const PERFIS_ATRIBUIVEIS = [Perfil.ADMIN, Perfil.USUARIO];
