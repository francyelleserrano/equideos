import { Column, Entity, PrimaryColumn } from "typeorm";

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

    @Column({ type: "varchar", length: 256 })
    pelagem!: string;
}