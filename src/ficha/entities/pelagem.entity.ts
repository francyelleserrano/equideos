import { Column, Entity, PrimaryColumn } from "typeorm";

@Entity("pelagem")
export class Pelagem {
    @PrimaryColumn({ type: "varchar", length: 36 })
    id!: string;

    @Column({ type: "varchar", length: 256 })
    nome!: string;

}