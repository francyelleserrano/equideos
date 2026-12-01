
import {Column, Entity, PrimaryColumn, ManyToOne, JoinColumn,} from "typeorm";
import { FichaSanitaria } from "./ficha-sanitaria.entity";

@Entity("vacinacao")
export class Vacinacao {

    @PrimaryColumn({ type: "varchar", length: 36 })
    id!: string;

    @Column({ type: "varchar", length: 36, name: "ficha_sanitaria_id" })
    fichaSanitariaId!: string;

    @ManyToOne(() => FichaSanitaria, (ficha) => ficha.vacinacoes, { onDelete: "CASCADE" })
    @JoinColumn({ name: "ficha_sanitaria_id" })
    fichaSanitaria!: FichaSanitaria;

    @Column({ type: "varchar", length: 256, name: "nome_vacina" })
    nomeVacina!: string;

    @Column({ type: "date", name: "data_aplicacao" })
    dataAplicacao!: string;

    @Column({ type: "varchar", length: 100, nullable: true })
    dose!: string | null;

    @Column({ type: "varchar", length: 100, nullable: true })
    lote!: string | null;

    @Column({ type: "date", name: "proxima_dose", nullable: true })
    proximaDose!: string | null;
}
