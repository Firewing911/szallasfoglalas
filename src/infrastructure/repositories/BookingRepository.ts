import { DataSource, DeepPartial, Repository } from "typeorm";
import { Booking, BookingStatus } from "../../domain/entities/Booking";
import { Room } from "../../domain/entities/Room";

export class BookingRepository {
  private readonly repository: Repository<Booking>;

  constructor(private readonly dataSource: DataSource) {
    this.repository = dataSource.getRepository(Booking);
  }

  findAll(): Promise<Booking[]> {
    return this.repository.find({ order: { createdAt: "DESC" } });
  }

  findByGuest(guestId: string): Promise<Booking[]> {
    return this.repository.find({ where: { guestId }, order: { createdAt: "DESC" } });
  }

  findById(id: string): Promise<Booking | null> {
    return this.repository.findOne({ where: { id } });
  }

  save(booking: Booking): Promise<Booking> {
    return this.repository.save(booking);
  }

  createIfAvailable(data: DeepPartial<Booking>): Promise<Booking | null> {
    return this.saveIfAvailable(this.repository.create(data));
  }

  updateIfAvailable(booking: Booking): Promise<Booking | null> {
    return this.saveIfAvailable(booking);
  }

  private saveIfAvailable(booking: Booking): Promise<Booking | null> {
    return this.dataSource.transaction(async (manager) => {
      await manager
        .getRepository(Room)
        .createQueryBuilder("room")
        .setLock("pessimistic_write")
        .where("room.id = :roomId", { roomId: booking.roomId })
        .getOne();

      const overlapQuery = manager
        .getRepository(Booking)
        .createQueryBuilder("b")
        .where("b.roomId = :roomId", { roomId: booking.roomId })
        .andWhere("b.status = :status", { status: BookingStatus.CONFIRMED })
        .andWhere("b.checkIn < :checkOut", { checkOut: booking.checkOut })
        .andWhere("b.checkOut > :checkIn", { checkIn: booking.checkIn });

      if (booking.id) {
        overlapQuery.andWhere("b.id != :id", { id: booking.id });
      }

      if ((await overlapQuery.getCount()) > 0) {
        return null;
      }
      return manager.getRepository(Booking).save(booking);
    });
  }
}
