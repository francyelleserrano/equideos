import { Column, DeleteDateColumn, Entity, PrimaryColumn } from "typeorm";

@Entity("pelagem")
export class Pelagem {
    @PrimaryColumn({ type: "varchar", length: 36 })
    id!: string;

    @Column({ type: "varchar", length: 256 })
    nome!: string;

    // Soft delete: a pelagem some das listagens, mas os equídeos que já a usam continuam mostrando
    @DeleteDateColumn({ name: "deleted_at", nullable: true })
    deletedAt?: Date | null;
}