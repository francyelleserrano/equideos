import { Column, Entity, PrimaryColumn } from "typeorm";

@Entity("local")
export class Local {
    @PrimaryColumn({ type: "varchar", length: 36 })
    id!: string;

    @Column({ type: "varchar", length: 256 })
    nome!: string;
}