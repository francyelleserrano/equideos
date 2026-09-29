import { Column, Entity, PrimaryColumn } from "typeorm";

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
}