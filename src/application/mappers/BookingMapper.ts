import { Booking } from '../../domain/entities/Booking';
import { BookingResponseDto } from '../dtos/booking.dto';

export class BookingMapper {
  static toResponse(booking: Booking): BookingResponseDto {
    return {
      id: booking.id,
      guestId: booking.guestId,
      roomId: booking.roomId,
      checkIn: booking.checkIn,
      checkOut: booking.checkOut,
      guestCount: booking.guestCount,
      totalPrice: booking.totalPrice,
      status: booking.status,
      createdAt: booking.createdAt.toISOString(),
    };
  }
}
