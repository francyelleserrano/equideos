
import {Column, Entity, PrimaryColumn, OneToOne, JoinColumn,} from "typeorm";
import { Equideo } from "./equideo.entity";

@Entity("ficha_sanitaria")
export class FichaSanitaria {

    @PrimaryColumn({ type: "varchar", length: 36 })
    id!: string;

    @Column({ type: "varchar", length: 36, name: "equideo_id", unique: true })
    equideoId!: string;

    @OneToOne(() => Equideo)
    @JoinColumn({ name: "equideo_id" })
    equideo!: Equideo;

    @Column({ type: "text", name: "observacoes_gerais", nullable: true })
    observacoesGerais!: string | null;
}
