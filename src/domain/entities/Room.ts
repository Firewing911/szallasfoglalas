import { Check, Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, Unique } from 'typeorm';
import { Accommodation } from './Accommodation';

@Entity('rooms')
@Unique('uq_rooms_accommodation_room_number', ['accommodationId', 'roomNumber'])
@Check('chk_rooms_capacity', '"capacity" >= 1')
@Check('chk_rooms_price', '"price_per_night" > 0')
export class Room {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'accommodation_id', type: 'uuid' })
  accommodationId!: string;

  @ManyToOne(() => Accommodation, (accommodation) => accommodation.rooms, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'accommodation_id' })
  accommodation!: Accommodation;

  @Column({ name: 'room_number', type: 'varchar', length: 20 })
  roomNumber!: string;

  @Column({ type: 'integer' })
  capacity!: number;

  @Column({ name: 'price_per_night', type: 'integer' })
  pricePerNight!: number;
}
