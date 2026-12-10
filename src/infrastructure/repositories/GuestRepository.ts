import { DeepPartial, Repository } from 'typeorm';
import { Guest } from '../../domain/entities/Guest';

export class GuestRepository {
  constructor(private readonly repository: Repository<Guest>) {}

  findByEmail(email: string): Promise<Guest | null> {
    return this.repository.findOne({ where: { email } });
  }

  findById(id: string): Promise<Guest | null> {
    return this.repository.findOne({ where: { id } });
  }

  create(data: DeepPartial<Guest>): Promise<Guest> {
    return this.repository.save(this.repository.create(data));
  }
}
