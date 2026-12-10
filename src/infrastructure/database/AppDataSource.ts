import { DataSource } from 'typeorm';
import { env } from '../../config/env';
import { Accommodation } from '../../domain/entities/Accommodation';
import { Booking } from '../../domain/entities/Booking';
import { Guest } from '../../domain/entities/Guest';
import { Room } from '../../domain/entities/Room';

export const AppDataSource = new DataSource({
  type: 'postgres',
  host: env.db.host,
  port: env.db.port,
  username: env.db.user,
  password: env.db.password,
  database: env.db.name,
  // Fejlesztéshez megengedett. Élesben migrációt kell használni (lásd README).
  synchronize: true,
  logging: false,
  entities: [Guest, Accommodation, Room, Booking],
});
