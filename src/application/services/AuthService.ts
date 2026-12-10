import bcrypt from "bcrypt";
import jwt, { SignOptions } from "jsonwebtoken";
import { env } from "../../config/env";
import { EmailService } from "../../communication/email/EmailService";
import { Guest, Role } from "../../domain/entities/Guest";
import { PG_UNIQUE_VIOLATION, hasPgErrorCode } from "../../infrastructure/database/pgErrors";
import { GuestRepository } from "../../infrastructure/repositories/GuestRepository";
import { logger } from "../../infrastructure/logging/logger";
import {
  AuthResponseDto,
  LoginRequestDto,
  RegisterRequestDto,
  UserResponseDto,
} from "../dtos/auth.dto";
import { AppError, ConflictError, UnauthorizedError } from "../errors/AppError";
import { GuestMapper } from "../mappers/GuestMapper";

const DUMMY_HASH = bcrypt.hashSync("nem-letezo-jelszo", env.bcryptSaltRounds);

export class AuthService {
  constructor(
    private readonly guestRepository: GuestRepository,
    private readonly emailService: EmailService,
  ) { }

  async register(dto: RegisterRequestDto): Promise<UserResponseDto> {
    const email = dto.email.trim().toLowerCase();

    if (await this.guestRepository.findByEmail(email)) {
      throw new ConflictError("EMAIL_TAKEN", "Ezzel az email címmel már regisztráltak.");
    }

    const passwordHash = await bcrypt.hash(dto.password, env.bcryptSaltRounds);

    let guest: Guest;
    try {
      guest = await this.guestRepository.create({
        name: dto.name,
        email,
        passwordHash,
        phone: dto.phone ?? null,
        role: Role.USER,
      });
    } catch (error) {
      if (hasPgErrorCode(error, PG_UNIQUE_VIOLATION)) {
        throw new ConflictError("EMAIL_TAKEN", "Ezzel az email címmel már regisztráltak.");
      }
      throw error;
    }

    const guestId = guest.id;
    this.emailService.sendWelcome(guest).catch((error: unknown) => {
      logger.warn(
        {
          guestId,
          reason: error instanceof Error ? error.message : "ismeretlen hiba",
        },
        "Az üdvözlő email küldése sikertelen",
      );
    });

    return GuestMapper.toResponse(guest);
  }

  async login(dto: LoginRequestDto): Promise<AuthResponseDto> {
    const guest = await this.guestRepository.findByEmail(dto.email.trim().toLowerCase());
    const passwordMatches = await bcrypt.compare(dto.password, guest?.passwordHash ?? DUMMY_HASH);

    if (!guest || !passwordMatches) {
      throw new AppError(401, "INVALID_CREDENTIALS", "Hibás email vagy jelszó.");
    }

    const token = jwt.sign({ role: guest.role }, env.jwtSecret, {
      subject: guest.id,
      algorithm: "HS256",
      expiresIn: env.jwtExpiresIn as SignOptions["expiresIn"],
    });

    return { token, expiresIn: env.jwtExpiresIn, user: GuestMapper.toResponse(guest) };
  }

  async me(userId: string): Promise<UserResponseDto> {
    const guest = await this.guestRepository.findById(userId);
    if (!guest) {
      throw new UnauthorizedError("A felhasználó már nem létezik.");
    }
    return GuestMapper.toResponse(guest);
  }
}
