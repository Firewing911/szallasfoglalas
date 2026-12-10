import { DeepPartial, Repository } from "typeorm";
import { Accommodation } from "../../domain/entities/Accommodation";

export class AccommodationRepository {
  constructor(private readonly repository: Repository<Accommodation>) { }

  findAll(): Promise<Accommodation[]> {
    return this.repository.find({
      relations: { rooms: true },
      order: { name: "ASC", rooms: { roomNumber: "ASC" } },
    });
  }

  findById(id: string): Promise<Accommodation | null> {
    return this.repository.findOne({
      where: { id },
      relations: { rooms: true },
      order: { rooms: { roomNumber: "ASC" } },
    });
  }

  async exists(id: string): Promise<boolean> {
    return (await this.repository.count({ where: { id } })) > 0;
  }

  create(data: DeepPartial<Accommodation>): Promise<Accommodation> {
    return this.repository.save(this.repository.create(data));
  }

  save(data: DeepPartial<Accommodation>): Promise<DeepPartial<Accommodation>> {
    return this.repository.save(data);
  }

  async delete(id: string): Promise<void> {
    await this.repository.delete(id);
  }
}
