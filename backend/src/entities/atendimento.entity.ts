
import {Column, Entity, PrimaryColumn, ManyToOne, JoinColumn,} from "typeorm";
import { FichaSanitaria } from "./ficha-sanitaria.entity";

@Entity("atendimento")
export class Atendimento {

    @PrimaryColumn({ type: "varchar", length: 36 })
    id!: string;

    @Column({ type: "varchar", length: 36, name: "ficha_sanitaria_id" })
    fichaSanitariaId!: string;

    @ManyToOne(() => FichaSanitaria, (ficha) => ficha.atendimentos, { onDelete: "CASCADE" })
    @JoinColumn({ name: "ficha_sanitaria_id" })
    fichaSanitaria!: FichaSanitaria;

    @Column({ type: "date", name: "data_atendimento" })
    dataAtendimento!: string;

    @Column({ type: "varchar", length: 256 })
    veterinario!: string;

    @Column({ type: "text" })
    motivo!: string;

    @Column({ type: "text", nullable: true })
    diagnostico!: string | null;

    @Column({ type: "text", nullable: true })
    observacoes!: string | null;
}
