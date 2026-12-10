import { Role } from "../../domain/entities/Guest";

export interface RegisterRequestDto {
  name: string;
  email: string;
  password: string;
  phone?: string;
}

export interface LoginRequestDto {
  email: string;
  password: string;
}

export interface UserResponseDto {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: Role;
}

export interface AuthResponseDto {
  token: string;
  expiresIn: string;
  user: UserResponseDto;
}

export interface AuthUser {
  id: string;
  role: Role;
}
