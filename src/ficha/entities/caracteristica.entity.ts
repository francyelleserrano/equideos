import { Column, Entity, PrimaryColumn } from "typeorm";

@Entity("caracteristica")
export class Caracteristica {
    @PrimaryColumn({ type: "varchar", length: 36 })
    id!: string;

    @Column({ type: "varchar", length: 36, name: "local_id" })
    localId!: string;

    @Column({ type: "varchar", length: 256 })
    nome!: string;

    @Column({ type: "varchar", length: 512, nullable: true })
    descricao?: string;

    @Column({ type: "varchar", length: 256, nullable: true })
    simbolo?: string;
}