import { DataSource } from "typeorm";
import { Redis } from "ioredis";
import { env } from "./config/env";
import { AccommodationController } from "./api/controllers/AccommodationController";
import { AuthController } from "./api/controllers/AuthController";
import { BookingController } from "./api/controllers/BookingController";
import { createRateLimiter } from "./api/middlewares/rateLimit";
import { AccommodationService } from "./application/services/AccommodationService";
import { AuthService } from "./application/services/AuthService";
import { BookingService } from "./application/services/BookingService";
import { EmailService } from "./communication/email/EmailService";
import { GeocodingClient } from "./communication/geocoding/GeocodingClient";
import { Accommodation } from "./domain/entities/Accommodation";
import { Guest } from "./domain/entities/Guest";
import { Room } from "./domain/entities/Room";
import { RedisCacheService } from "./infrastructure/cache/RedisCacheService";
import { AccommodationRepository } from "./infrastructure/repositories/AccommodationRepository";
import { BookingRepository } from "./infrastructure/repositories/BookingRepository";
import { GuestRepository } from "./infrastructure/repositories/GuestRepository";
import { RoomRepository } from "./infrastructure/repositories/RoomRepository";

export function createContainer(dataSource: DataSource, redis: Redis) {
  // Infrastructure
  const cache = new RedisCacheService(redis);
  const guestRepository = new GuestRepository(dataSource.getRepository(Guest));
  const accommodationRepository = new AccommodationRepository(
    dataSource.getRepository(Accommodation),
  );
  const roomRepository = new RoomRepository(dataSource.getRepository(Room));
  const bookingRepository = new BookingRepository(dataSource);

  // Communication
  const emailService = new EmailService();
  const geocodingClient = new GeocodingClient(cache);

  // Application
  const authService = new AuthService(guestRepository, emailService);
  const bookingService = new BookingService(bookingRepository, roomRepository);
  const accommodationService = new AccommodationService(
    accommodationRepository,
    roomRepository,
    geocodingClient,
    cache,
  );

  // API
  return {
    authController: new AuthController(authService),
    bookingController: new BookingController(bookingService),
    accommodationController: new AccommodationController(accommodationService),
    generalRateLimiter: createRateLimiter(cache, {
      keyPrefix: "general",
      windowSeconds: env.rateLimit.windowSeconds,
      max: env.rateLimit.max,
    }),
    authRateLimiter: createRateLimiter(cache, {
      keyPrefix: "auth",
      windowSeconds: env.rateLimit.windowSeconds,
      max: env.rateLimit.authMax,
    }),
  };
}

export type Container = ReturnType<typeof createContainer>;
