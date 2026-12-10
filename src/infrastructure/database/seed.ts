import bcrypt from "bcrypt";
import { DataSource } from "typeorm";
import { env } from "../../config/env";
import { Accommodation } from "../../domain/entities/Accommodation";
import { Guest, Role } from "../../domain/entities/Guest";
import { Room } from "../../domain/entities/Room";
import { logger } from "../logging/logger";

const TEST_USERS = [
  { name: "Teszt Admin", email: "admin@example.com", password: "Admin123!", role: Role.ADMIN },
  { name: "Teszt Felhasználó", email: "user@example.com", password: "User12345!", role: Role.USER },
];

export async function seedTestData(dataSource: DataSource): Promise<void> {
  const guests = dataSource.getRepository(Guest);
  const accommodations = dataSource.getRepository(Accommodation);
  const rooms = dataSource.getRepository(Room);

  for (const testUser of TEST_USERS) {
    if (await guests.findOne({ where: { email: testUser.email } })) {
      continue;
    }
    await guests.save(
      guests.create({
        name: testUser.name,
        email: testUser.email,
        passwordHash: await bcrypt.hash(testUser.password, env.bcryptSaltRounds),
        phone: null,
        role: testUser.role,
      }),
    );
    logger.info({ email: testUser.email, role: testUser.role }, "Tesztfelhasználó létrehozva");
  }

  if ((await accommodations.count()) === 0) {
    const accommodation = await accommodations.save(
      accommodations.create({
        name: "Balatoni Panzió",
        description: "Családias panzió a Balaton partján.",
        country: "Magyarország",
        city: "Siófok",
        postalCode: "8600",
        street: "Fő utca 1.",
        latitude: null,
        longitude: null,
      }),
    );
    const sampleRooms = [
      { roomNumber: "101", capacity: 2, pricePerNight: 18000 },
      { roomNumber: "102", capacity: 3, pricePerNight: 24000 },
      { roomNumber: "201", capacity: 4, pricePerNight: 32000 },
    ];
    for (const sampleRoom of sampleRooms) {
      await rooms.save(rooms.create({ accommodationId: accommodation.id, ...sampleRoom }));
    }
    logger.info("Minta szállás létrehozva");
  }
}
