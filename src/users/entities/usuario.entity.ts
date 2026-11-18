import { Column, Entity, PrimaryColumn } from "typeorm";
import { Perfil } from "../perfil.enum";

@Entity("usuário")
export class Usuario {

    @PrimaryColumn({ type: "varchar", length: 36, name: "id_usuario" })
    id!: string;

    @Column({ type: "varchar", length: 256 })
    nome!: string;

    @Column({ type: "varchar", length: 256, nullable: true })
    email?: string;

    @Column({ type: "varchar", length: 255 })
    senha!: string;

    @Column({ type: "varchar", length: 16, default: Perfil.USUARIO })
    perfil!: Perfil;
}