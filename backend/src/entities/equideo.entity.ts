import { Column, Entity, PrimaryColumn, ManyToOne, OneToMany, JoinColumn } from "typeorm";
import { Pelagem } from "./pelagem.entity";
import { Raca } from "./raca.entity";
import { Foto } from "./foto.entity";
import { Caracteristica } from "./caracteristica.entity";

@Entity("Equídeo")
export class Equideo {

    @PrimaryColumn({ type: "varchar", length: 36, name: "pk_id_equideo" })
    id!: string;

    @Column({ type: "varchar", length: 256 })
    nome!: string;

    @Column({ type: "varchar", length: 1 })
    sexo!: string;

    @Column({ type: "date", name: "data_nascimento" })
    dataNascimento!: string;

    @Column({ type: "varchar", length: 36, name: "raca_id", nullable: true })
    racaId!: string;

    @ManyToOne(() => Raca)
    @JoinColumn({ name: "raca_id" })
    raca!: Raca;

    @Column({ type: "varchar", length: 256, name: "raca", nullable: true, select: false })
    racaTexto?: string | null;

    @Column({ type: "varchar", length: 36, name: "pelagem_id" })
    pelagemId!: string;

    @ManyToOne(() => Pelagem)
    @JoinColumn({ name: "pelagem_id" })
    pelagem!: Pelagem;

    @Column({ type: "varchar", length: 36, name: "pai_id", nullable: true })
    paiId?: string | null;

    @ManyToOne(() => Equideo, { onDelete: "SET NULL" })
    @JoinColumn({ name: "pai_id" })
    pai?: Equideo | null;

    @Column({ type: "varchar", length: 36, name: "mae_id", nullable: true })
    maeId?: string | null;

    @ManyToOne(() => Equideo, { onDelete: "SET NULL" })
    @JoinColumn({ name: "mae_id" })
    mae?: Equideo | null;

    @Column({ type: "varchar", length: 256, name: "nome_pai", nullable: true })
    nomePai?: string | null;

    @Column({ type: "varchar", length: 256, name: "nome_mae", nullable: true })
    nomeMae?: string | null;

    @OneToMany(() => Foto, (foto) => foto.equideo, { cascade: true })
    fotos?: Foto[];

    @OneToMany(() => Caracteristica, (caracteristica) => caracteristica.equideo)
    caracteristicas?: Caracteristica[];

}