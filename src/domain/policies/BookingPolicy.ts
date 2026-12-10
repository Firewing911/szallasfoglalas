import { Room } from "../entities/Room";
import { DomainValidationError } from "../errors/DomainValidationError";

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const HUNGARIAN_TIME_ZONE = "Europe/Budapest";
const MAX_TOTAL_PRICE = 2_147_483_647;

export class BookingPolicy {
  static assertValidDates(checkIn: string, checkOut: string): void {
    if (checkOut <= checkIn) {
      throw new DomainValidationError(
        "A távozás napjának későbbinek kell lennie az érkezésnél.",
        "checkOut",
      );
    }
  }

  static todayInBudapest(now: Date = new Date()): string {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: HUNGARIAN_TIME_ZONE,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(now);
  }

  static assertNotInPast(checkIn: string, today: string = BookingPolicy.todayInBudapest()): void {
    if (checkIn < today) {
      throw new DomainValidationError("Az érkezés napja nem lehet múltbeli dátum.", "checkIn");
    }
  }

  static assertCapacity(room: Room, guestCount: number): void {
    if (guestCount > room.capacity) {
      throw new DomainValidationError(
        `A szobában legfeljebb ${room.capacity} vendég fér el.`,
        "guestCount",
      );
    }
  }

  static calculateNights(checkIn: string, checkOut: string): number {
    const difference = Date.parse(`${checkOut}T00:00:00Z`) - Date.parse(`${checkIn}T00:00:00Z`);
    return Math.round(difference / MS_PER_DAY);
  }

  static calculatePrice(room: Room, checkIn: string, checkOut: string): number {
    const price = BookingPolicy.calculateNights(checkIn, checkOut) * room.pricePerNight;
    if (price > MAX_TOTAL_PRICE) {
      throw new DomainValidationError("A foglalás időtartama túl hosszú.", "checkOut");
    }
    return price;
  }
}
