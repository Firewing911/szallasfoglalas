import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from "typeorm";
import { Guest } from "./Guest";
import { Room } from "./Room";

export enum BookingStatus {
  CONFIRMED = "CONFIRMED",
  CANCELLED = "CANCELLED",
}

@Entity("bookings")
@Index("idx_bookings_room_dates", ["roomId", "checkIn", "checkOut"])
@Index("idx_bookings_guest", ["guestId"])
@Check("chk_bookings_dates", '"check_out" > "check_in"')
@Check("chk_bookings_guest_count", '"guest_count" >= 1')
export class Booking {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ name: "guest_id", type: "uuid" })
  guestId!: string;

  @ManyToOne(() => Guest, { nullable: false, onDelete: "RESTRICT" })
  @JoinColumn({ name: "guest_id" })
  guest!: Guest;

  @Column({ name: "room_id", type: "uuid" })
  roomId!: string;

  @ManyToOne(() => Room, { nullable: false, onDelete: "RESTRICT" })
  @JoinColumn({ name: "room_id" })
  room!: Room;

  @Column({ name: "check_in", type: "date" })
  checkIn!: string;

  @Column({ name: "check_out", type: "date" })
  checkOut!: string;

  @Column({ name: "guest_count", type: "integer" })
  guestCount!: number;

  @Column({ name: "total_price", type: "integer" })
  totalPrice!: number;

  @Column({
    type: "enum",
    enum: BookingStatus,
    enumName: "booking_status",
    default: BookingStatus.CONFIRMED,
  })
  status!: BookingStatus;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;
}
