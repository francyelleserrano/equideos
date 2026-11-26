
import {Column, Entity, PrimaryColumn, ManyToOne, JoinColumn,} from "typeorm";
import { Equideo } from "./equideo.entity";

// Vistas do desenho do cavalo em que um símbolo pode ser posicionado
export enum VistaCaracteristica {
    ESQUERDA = "esquerda",
    DIREITA = "direita",
    FRENTE = "frente",
    POSTERIOR = "posterior",
}

@Entity("caracteristica")
export class Caracteristica {

    @PrimaryColumn({ type: "varchar", length: 36 })
    id!: string;

    @Column({ type: "varchar", length: 36, name: "equideo_id" })
    equideoId!: string;

    @ManyToOne(() => Equideo, (equideo) => equideo.caracteristicas, {
        onDelete: "CASCADE",
    })
    @JoinColumn({ name: "equideo_id" })
    equideo!: Equideo;

    @Column({ type: "varchar", length: 256 })
    nome!: string;

    @Column({ type: "varchar", length: 16 })
    vista!: VistaCaracteristica;

    // Coordenadas relativas (0 a 1) à largura e à altura da vista, a partir do canto superior esquerdo
    @Column({ type: "float", name: "coordenada_x" })
    coordenadaX!: number;

    @Column({ type: "float", name: "coordenada_y" })
    coordenadaY!: number;

    @Column({ type: "varchar", length: 512, nullable: true })
    imagem!: string | null;

    @Column({ type: "text" })
    alt!: string;
}
