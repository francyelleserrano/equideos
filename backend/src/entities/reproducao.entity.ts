
import { Column, Entity, PrimaryColumn, ManyToOne, JoinColumn } from "typeorm";
import { Equideo } from "./equideo.entity";

export enum TipoCobertura {
    MONTA_NATURAL = "Monta natural",
    INSEMINACAO_ARTIFICIAL = "Inseminação artificial",
}

export enum SituacaoReproducao {
    EM_ANDAMENTO = "Em andamento",
    CONCLUIDA = "Concluída",
    INTERROMPIDA = "Interrompida"
}

@Entity("reproducao")
export class Reproducao {
    @PrimaryColumn({ type: "varchar", length: 36 })
    id!: string;

    @Column({ type: "varchar", length: 36, name: "equideo_id" })
    equideoId!: string;

    @ManyToOne(() => Equideo, { onDelete: "CASCADE" })
    @JoinColumn({ name: "equideo_id" })
    equideo!: Equideo;

    @Column({ type: "varchar", length: 36, name: "reprodutor_id", nullable: true })
    reprodutorId!: string | null;

    @ManyToOne(() => Equideo, { nullable: true, onDelete: "SET NULL" })
    @JoinColumn({ name: "reprodutor_id" })
    reprodutor!: Equideo | null;

    @Column({ type: "varchar", length: 256, name: "nome_reprodutor", nullable: true })
    nomeReprodutor!: string | null;

    @Column({ type: "varchar", length: 30, name: "tipo_cobertura" })
    tipoCobertura!: TipoCobertura;

    @Column({ type: "date", name: "data_cobertura", nullable: true })
    dataCobertura!: string | null;

    @Column({ type: "date", name: "data_confirmacao_prenhez", nullable: true })
    dataConfirmacaoPrenhez!: string | null;

    @Column({ type: "date", name: "data_prevista_parto", nullable: true })
    dataPrevistaParto!: string | null;

    @Column({ type: "date", name: "data_parto", nullable: true })
    dataParto!: string | null;

    @Column({ type: "varchar", length: 20 })
    situacao!: SituacaoReproducao;
}
