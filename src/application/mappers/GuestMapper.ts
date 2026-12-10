import { Guest } from "../../domain/entities/Guest";
import { UserResponseDto } from "../dtos/auth.dto";

export class GuestMapper {
  static toResponse(guest: Guest): UserResponseDto {
    return {
      id: guest.id,
      name: guest.name,
      email: guest.email,
      phone: guest.phone ?? undefined,
      role: guest.role,
    };
  }
}
