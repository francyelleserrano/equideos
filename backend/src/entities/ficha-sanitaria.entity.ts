
import {Column, Entity, PrimaryColumn, OneToOne, OneToMany, JoinColumn,} from "typeorm";
import { Equideo } from "./equideo.entity";
import { Atendimento } from "./atendimento.entity";
import { Vacinacao } from "./vacinacao.entity";

@Entity("ficha_sanitaria")
export class FichaSanitaria {

    @PrimaryColumn({ type: "varchar", length: 36 })
    id!: string;

    @Column({ type: "varchar", length: 36, name: "equideo_id", unique: true })
    equideoId!: string;

    @OneToOne(() => Equideo, { onDelete: "CASCADE" })
    @JoinColumn({ name: "equideo_id" })
    equideo!: Equideo;

    @Column({ type: "text", name: "observacoes_gerais", nullable: true })
    observacoesGerais!: string | null;

    @OneToMany(() => Atendimento, (atendimento) => atendimento.fichaSanitaria)
    atendimentos?: Atendimento[];

    @OneToMany(() => Vacinacao, (vacinacao) => vacinacao.fichaSanitaria)
    vacinacoes?: Vacinacao[];
}
