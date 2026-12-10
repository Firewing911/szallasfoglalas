import { Accommodation } from '../../domain/entities/Accommodation';
import { AccommodationResponseDto } from '../dtos/accommodation.dto';
import { RoomMapper } from './RoomMapper';

export class AccommodationMapper {
  static toResponse(accommodation: Accommodation): AccommodationResponseDto {
    return {
      id: accommodation.id,
      name: accommodation.name,
      description: accommodation.description ?? undefined,
      country: accommodation.country,
      city: accommodation.city,
      postalCode: accommodation.postalCode,
      street: accommodation.street,
      latitude: accommodation.latitude ?? undefined,
      longitude: accommodation.longitude ?? undefined,
      rooms: accommodation.rooms?.map((room) => RoomMapper.toResponse(room)),
    };
  }
}
