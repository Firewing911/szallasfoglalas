import { Room } from '../../domain/entities/Room';
import { RoomResponseDto } from '../dtos/accommodation.dto';

export class RoomMapper {
  static toResponse(room: Room): RoomResponseDto {
    return {
      id: room.id,
      accommodationId: room.accommodationId,
      roomNumber: room.roomNumber,
      capacity: room.capacity,
      pricePerNight: room.pricePerNight,
    };
  }
}
