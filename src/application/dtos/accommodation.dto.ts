export interface CreateAccommodationDto {
  name: string;
  description?: string;
  country: string;
  city: string;
  postalCode: string;
  street: string;
}

export type UpdateAccommodationDto = Partial<CreateAccommodationDto>;

export interface CreateRoomDto {
  roomNumber: string;
  capacity: number;
  pricePerNight: number;
}

export type UpdateRoomDto = Partial<CreateRoomDto>;

export interface RoomResponseDto {
  id: string;
  accommodationId: string;
  roomNumber: string;
  capacity: number;
  pricePerNight: number;
}

export interface AccommodationResponseDto {
  id: string;
  name: string;
  description?: string;
  country: string;
  city: string;
  postalCode: string;
  street: string;
  latitude?: number;
  longitude?: number;
  rooms?: RoomResponseDto[];
}

export interface GeocodeResponseDto {
  latitude: number;
  longitude: number;
  displayName: string;
}
