import { Column, Entity, PrimaryColumn, ManyToOne, JoinColumn } from "typeorm";
import { Equideo } from "./equideo.entity";

@Entity("foto")
export class Foto {
    @PrimaryColumn({ type: "varchar", length: 36 })
    id!: string;

    @Column({ type: "varchar", length: 512 })
    url!: string;

    @Column({ type: "varchar", length: 36, name: "equideo_id" })
    equideoId!: string;

    @ManyToOne(() => Equideo, (equideo) => equideo.fotos, { onDelete: "CASCADE" })
    @JoinColumn({ name: "equideo_id" })
    equideo!: Equideo;
}
