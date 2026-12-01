import { Column, Entity, PrimaryColumn } from "typeorm";
import { Perfil } from "../perfil.enum";

@Entity("usuário")
export class Usuario {

    @PrimaryColumn({ type: "varchar", length: 36, name: "id_usuario" })
    id!: string;

    // Identifica a pessoa para a super admin; não é usado no login
    @Column({ type: "varchar", length: 256 })
    nome!: string;

    // Usado no login. Nullable só para não quebrar linhas antigas sem email
    @Column({ type: "varchar", length: 256, nullable: true, unique: true })
    email?: string;

    @Column({ type: "varchar", length: 255 })
    senha!: string;

    @Column({ type: "varchar", length: 16, default: Perfil.USUARIO })
    perfil!: Perfil;

    // Senha provisória: precisa ser trocada antes de usar o sistema
    @Column({ type: "boolean", default: false })
    trocarSenha!: boolean;
}
