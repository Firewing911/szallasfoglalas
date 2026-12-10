import { Column, CreateDateColumn, Entity, OneToMany, PrimaryGeneratedColumn } from "typeorm";
import { numericTransformer } from "./numeric.transformer";
import { Room } from "./Room";

@Entity("accommodations")
export class Accommodation {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ type: "varchar", length: 150 })
  name!: string;

  @Column({ type: "text", nullable: true })
  description!: string | null;

  @Column({ type: "varchar", length: 100 })
  country!: string;

  @Column({ type: "varchar", length: 100 })
  city!: string;

  @Column({ name: "postal_code", type: "varchar", length: 20 })
  postalCode!: string;

  @Column({ type: "varchar", length: 200 })
  street!: string;

  @Column({
    type: "numeric",
    precision: 9,
    scale: 6,
    nullable: true,
    transformer: numericTransformer,
  })
  latitude!: number | null;

  @Column({
    type: "numeric",
    precision: 9,
    scale: 6,
    nullable: true,
    transformer: numericTransformer,
  })
  longitude!: number | null;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;

  @OneToMany(() => Room, (room) => room.accommodation)
  rooms!: Room[];
}
