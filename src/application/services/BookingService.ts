import { Booking, BookingStatus } from "../../domain/entities/Booking";
import { Role } from "../../domain/entities/Guest";
import { BookingPolicy } from "../../domain/policies/BookingPolicy";
import { BookingRepository } from "../../infrastructure/repositories/BookingRepository";
import { RoomRepository } from "../../infrastructure/repositories/RoomRepository";
import { AuthUser } from "../dtos/auth.dto";
import { BookingResponseDto, CreateBookingDto, UpdateBookingDto } from "../dtos/booking.dto";
import { ConflictError, ForbiddenError, NotFoundError } from "../errors/AppError";
import { BookingMapper } from "../mappers/BookingMapper";

const OVERLAP_MESSAGE = "A szoba a megadott időszakban már foglalt.";

export class BookingService {
  constructor(
    private readonly bookingRepository: BookingRepository,
    private readonly roomRepository: RoomRepository,
  ) { }

  async list(user: AuthUser): Promise<BookingResponseDto[]> {
    const bookings =
      user.role === Role.ADMIN
        ? await this.bookingRepository.findAll()
        : await this.bookingRepository.findByGuest(user.id);
    return bookings.map((booking) => BookingMapper.toResponse(booking));
  }

  async getById(id: string, user: AuthUser): Promise<BookingResponseDto> {
    return BookingMapper.toResponse(await this.getAuthorized(id, user));
  }

  async create(userId: string, dto: CreateBookingDto): Promise<BookingResponseDto> {
    const room = await this.roomRepository.findById(dto.roomId);
    if (!room) {
      throw new NotFoundError("A szoba nem található.");
    }

    BookingPolicy.assertValidDates(dto.checkIn, dto.checkOut);
    BookingPolicy.assertNotInPast(dto.checkIn);
    BookingPolicy.assertCapacity(room, dto.guestCount);

    const booking = await this.bookingRepository.createIfAvailable({
      guestId: userId,
      roomId: room.id,
      checkIn: dto.checkIn,
      checkOut: dto.checkOut,
      guestCount: dto.guestCount,
      totalPrice: BookingPolicy.calculatePrice(room, dto.checkIn, dto.checkOut),
      status: BookingStatus.CONFIRMED,
    });
    if (!booking) {
      throw new ConflictError("BOOKING_OVERLAP", OVERLAP_MESSAGE);
    }

    return BookingMapper.toResponse(booking);
  }

  async update(id: string, user: AuthUser, dto: UpdateBookingDto): Promise<BookingResponseDto> {
    const booking = await this.getAuthorized(id, user);
    this.assertNotCancelled(booking);

    const room = await this.roomRepository.findById(booking.roomId);
    if (!room) {
      throw new NotFoundError("A szoba nem található.");
    }

    const checkInChanged = dto.checkIn !== undefined && dto.checkIn !== booking.checkIn;
    const checkOutChanged = dto.checkOut !== undefined && dto.checkOut !== booking.checkOut;
    const datesChanged = checkInChanged || checkOutChanged;
    booking.checkIn = dto.checkIn ?? booking.checkIn;
    booking.checkOut = dto.checkOut ?? booking.checkOut;
    booking.guestCount = dto.guestCount ?? booking.guestCount;

    BookingPolicy.assertValidDates(booking.checkIn, booking.checkOut);
    if (checkInChanged) {
      BookingPolicy.assertNotInPast(booking.checkIn);
    }
    BookingPolicy.assertCapacity(room, booking.guestCount);

    if (datesChanged) {
      booking.totalPrice = BookingPolicy.calculatePrice(room, booking.checkIn, booking.checkOut);
    }

    const saved = await this.bookingRepository.updateIfAvailable(booking);
    if (!saved) {
      throw new ConflictError("BOOKING_OVERLAP", OVERLAP_MESSAGE);
    }

    return BookingMapper.toResponse(saved);
  }

  async cancel(id: string, user: AuthUser): Promise<void> {
    const booking = await this.getAuthorized(id, user);
    this.assertNotCancelled(booking);

    booking.status = BookingStatus.CANCELLED;
    await this.bookingRepository.save(booking);
  }

  private async getAuthorized(id: string, user: AuthUser): Promise<Booking> {
    const booking = await this.bookingRepository.findById(id);
    if (!booking) {
      throw new NotFoundError("A foglalás nem található.");
    }
    if (user.role !== Role.ADMIN && booking.guestId !== user.id) {
      throw new ForbiddenError();
    }
    return booking;
  }

  private assertNotCancelled(booking: Booking): void {
    if (booking.status === BookingStatus.CANCELLED) {
      throw new ConflictError("BOOKING_CANCELLED", "A foglalás már le van mondva.");
    }
  }
}
