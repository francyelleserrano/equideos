import { Column, Entity, PrimaryColumn, ManyToOne, JoinColumn } from "typeorm";
import { Pelagem } from "./pelagem.entity";

@Entity("Equídeo")
export class Equideo {

    @PrimaryColumn({ type: "varchar", length: 36, name: "pk_id_equideo" })
    id!: string;

    @Column({ type: "varchar", length: 256 })
    nome!: string;

    @Column({ type: "varchar", length: 1 })
    sexo!: string;

    @Column({ type: "int" })
    idade!: number;

    @Column({ type: "varchar", length: 256 })
    raca!: string;

    @Column({ type: "varchar", length: 36, name: "pelagem_id" })
    pelagemId!: string;

    @ManyToOne(() => Pelagem)
    @JoinColumn({ name: "pelagem_id" })
    pelagem!: Pelagem;
}