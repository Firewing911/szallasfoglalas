import { BookingStatus } from '../../domain/entities/Booking';

export interface CreateBookingDto {
  roomId: string;
  checkIn: string;
  checkOut: string;
  guestCount: number;
}

export interface UpdateBookingDto {
  checkIn?: string;
  checkOut?: string;
  guestCount?: number;
}

export interface BookingResponseDto {
  id: string;
  guestId: string;
  roomId: string;
  checkIn: string;
  checkOut: string;
  guestCount: number;
  totalPrice: number;
  status: BookingStatus;
  createdAt: string;
}
