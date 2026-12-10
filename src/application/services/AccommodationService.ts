import { DeepPartial } from "typeorm";
import { env } from "../../config/env";
import { GeocodingClient } from "../../communication/geocoding/GeocodingClient";
import { Accommodation } from "../../domain/entities/Accommodation";
import { RedisCacheService } from "../../infrastructure/cache/RedisCacheService";
import {
  PG_FOREIGN_KEY_VIOLATION,
  PG_UNIQUE_VIOLATION,
  hasPgErrorCode,
} from "../../infrastructure/database/pgErrors";
import { logger } from "../../infrastructure/logging/logger";
import { AccommodationRepository } from "../../infrastructure/repositories/AccommodationRepository";
import { RoomRepository } from "../../infrastructure/repositories/RoomRepository";
import {
  AccommodationResponseDto,
  CreateAccommodationDto,
  CreateRoomDto,
  GeocodeResponseDto,
  RoomResponseDto,
  UpdateAccommodationDto,
  UpdateRoomDto,
} from "../dtos/accommodation.dto";
import { ConflictError, NotFoundError } from "../errors/AppError";
import { AccommodationMapper } from "../mappers/AccommodationMapper";
import { RoomMapper } from "../mappers/RoomMapper";

const LIST_CACHE_KEY = "accommodations:list";
const ROOM_NUMBER_TAKEN_MESSAGE = "A szobaszám már használatban van ezen a szálláson.";

interface Address {
  street: string;
  postalCode: string;
  city: string;
  country: string;
}

export class AccommodationService {
  constructor(
    private readonly accommodationRepository: AccommodationRepository,
    private readonly roomRepository: RoomRepository,
    private readonly geocodingClient: GeocodingClient,
    private readonly cache: RedisCacheService,
  ) { }

  async list(): Promise<AccommodationResponseDto[]> {
    const cached = await this.cache.get<AccommodationResponseDto[]>(LIST_CACHE_KEY);
    if (cached) {
      return cached;
    }

    const accommodations = await this.accommodationRepository.findAll();
    const result = accommodations.map((accommodation) =>
      AccommodationMapper.toResponse(accommodation),
    );
    await this.cache.set(LIST_CACHE_KEY, result, env.cacheTtlSeconds);
    return result;
  }

  async getById(id: string): Promise<AccommodationResponseDto> {
    const accommodation = await this.accommodationRepository.findById(id);
    if (!accommodation) {
      throw new NotFoundError("A szállás nem található.");
    }
    return AccommodationMapper.toResponse(accommodation);
  }

  async create(dto: CreateAccommodationDto): Promise<AccommodationResponseDto> {
    const coordinates = await this.tryGeocode(AccommodationService.buildAddress(dto));

    const accommodation = await this.accommodationRepository.create({
      name: dto.name,
      description: dto.description ? dto.description : null,
      country: dto.country,
      city: dto.city,
      postalCode: dto.postalCode,
      street: dto.street,
      latitude: coordinates?.latitude ?? null,
      longitude: coordinates?.longitude ?? null,
    });
    accommodation.rooms = [];

    await this.invalidateList();
    return AccommodationMapper.toResponse(accommodation);
  }

  async update(id: string, dto: UpdateAccommodationDto): Promise<AccommodationResponseDto> {
    const accommodation = await this.accommodationRepository.findById(id);
    if (!accommodation) {
      throw new NotFoundError("A szállás nem található.");
    }

    const changes: DeepPartial<Accommodation> = {};
    if (dto.name !== undefined) changes.name = dto.name;
    if (dto.description !== undefined)
      changes.description = dto.description === "" ? null : dto.description;
    if (dto.country !== undefined) changes.country = dto.country;
    if (dto.city !== undefined) changes.city = dto.city;
    if (dto.postalCode !== undefined) changes.postalCode = dto.postalCode;
    if (dto.street !== undefined) changes.street = dto.street;

    const addressChanged =
      (dto.country !== undefined && dto.country !== accommodation.country) ||
      (dto.city !== undefined && dto.city !== accommodation.city) ||
      (dto.postalCode !== undefined && dto.postalCode !== accommodation.postalCode) ||
      (dto.street !== undefined && dto.street !== accommodation.street);

    if (addressChanged) {
      const coordinates = await this.tryGeocode(
        AccommodationService.buildAddress({
          street: dto.street ?? accommodation.street,
          postalCode: dto.postalCode ?? accommodation.postalCode,
          city: dto.city ?? accommodation.city,
          country: dto.country ?? accommodation.country,
        }),
      );
      changes.latitude = coordinates?.latitude ?? null;
      changes.longitude = coordinates?.longitude ?? null;
    }

    await this.accommodationRepository.save({ id, ...changes });
    await this.invalidateList();

    return this.getById(id);
  }

  async remove(id: string): Promise<void> {
    if (!(await this.accommodationRepository.exists(id))) {
      throw new NotFoundError("A szállás nem található.");
    }

    try {
      await this.accommodationRepository.delete(id);
    } catch (error) {
      if (hasPgErrorCode(error, PG_FOREIGN_KEY_VIOLATION)) {
        throw new ConflictError(
          "CONFLICT",
          "A szállás nem törölhető, mert a szobáihoz foglalások tartoznak.",
        );
      }
      throw error;
    }
    await this.invalidateList();
  }

  async addRoom(accommodationId: string, dto: CreateRoomDto): Promise<RoomResponseDto> {
    if (!(await this.accommodationRepository.exists(accommodationId))) {
      throw new NotFoundError("A szállás nem található.");
    }
    await this.assertRoomNumberFree(accommodationId, dto.roomNumber);

    try {
      const room = await this.roomRepository.create({
        accommodationId,
        roomNumber: dto.roomNumber,
        capacity: dto.capacity,
        pricePerNight: dto.pricePerNight,
      });
      await this.invalidateList();
      return RoomMapper.toResponse(room);
    } catch (error) {
      if (hasPgErrorCode(error, PG_UNIQUE_VIOLATION)) {
        throw new ConflictError("CONFLICT", ROOM_NUMBER_TAKEN_MESSAGE);
      }
      throw error;
    }
  }

  async updateRoom(
    accommodationId: string,
    roomId: string,
    dto: UpdateRoomDto,
  ): Promise<RoomResponseDto> {
    const room = await this.roomRepository.findInAccommodation(accommodationId, roomId);
    if (!room) {
      throw new NotFoundError("A szoba nem található.");
    }

    if (dto.roomNumber !== undefined && dto.roomNumber !== room.roomNumber) {
      await this.assertRoomNumberFree(accommodationId, dto.roomNumber);
    }

    room.roomNumber = dto.roomNumber ?? room.roomNumber;
    room.capacity = dto.capacity ?? room.capacity;
    room.pricePerNight = dto.pricePerNight ?? room.pricePerNight;

    const saved = await this.roomRepository.save(room);
    await this.invalidateList();
    return RoomMapper.toResponse(saved);
  }

  async removeRoom(accommodationId: string, roomId: string): Promise<void> {
    const room = await this.roomRepository.findInAccommodation(accommodationId, roomId);
    if (!room) {
      throw new NotFoundError("A szoba nem található.");
    }

    try {
      await this.roomRepository.delete(roomId);
    } catch (error) {
      if (hasPgErrorCode(error, PG_FOREIGN_KEY_VIOLATION)) {
        throw new ConflictError(
          "CONFLICT",
          "A szoba nem törölhető, mert foglalások tartoznak hozzá.",
        );
      }
      throw error;
    }
    await this.invalidateList();
  }

  geocode(address: string): Promise<GeocodeResponseDto> {
    return this.geocodingClient.geocode(address);
  }

  private async assertRoomNumberFree(accommodationId: string, roomNumber: string): Promise<void> {
    if (await this.roomRepository.findByNumber(accommodationId, roomNumber)) {
      throw new ConflictError("CONFLICT", ROOM_NUMBER_TAKEN_MESSAGE);
    }
  }

  private async tryGeocode(address: string): Promise<GeocodeResponseDto | null> {
    try {
      return await this.geocodingClient.geocode(address);
    } catch (error) {
      logger.warn(
        { reason: error instanceof Error ? error.message : "ismeretlen hiba" },
        "A koordináta lekérése nem sikerült, a szállás koordináta nélkül mentődik",
      );
      return null;
    }
  }

  private async invalidateList(): Promise<void> {
    await this.cache.del(LIST_CACHE_KEY);
  }

  private static buildAddress(address: Address): string {
    return `${address.street}, ${address.postalCode} ${address.city}, ${address.country}`;
  }
}
