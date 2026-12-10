import { DeepPartial, Repository } from 'typeorm';
import { Room } from '../../domain/entities/Room';

export class RoomRepository {
  constructor(private readonly repository: Repository<Room>) {}

  findById(id: string): Promise<Room | null> {
    return this.repository.findOne({ where: { id } });
  }

  findInAccommodation(accommodationId: string, roomId: string): Promise<Room | null> {
    return this.repository.findOne({ where: { id: roomId, accommodationId } });
  }

  findByNumber(accommodationId: string, roomNumber: string): Promise<Room | null> {
    return this.repository.findOne({ where: { accommodationId, roomNumber } });
  }

  create(data: DeepPartial<Room>): Promise<Room> {
    return this.repository.save(this.repository.create(data));
  }

  save(room: Room): Promise<Room> {
    return this.repository.save(room);
  }

  async delete(id: string): Promise<void> {
    await this.repository.delete(id);
  }
}
