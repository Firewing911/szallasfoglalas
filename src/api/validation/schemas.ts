import { Schema } from "../middlewares/validate";

const MAX_GUESTS = 100;
const MAX_PRICE_PER_NIGHT = 10_000_000;

export const registerSchema: Schema = {
  name: { type: "string", required: true, maxLength: 100 },
  email: { type: "email", required: true, maxLength: 255 },
  password: { type: "string", required: true, trim: false, minLength: 8, maxBytes: 72 },
  phone: { type: "string", maxLength: 30 },
};

export const loginSchema: Schema = {
  email: { type: "email", required: true, maxLength: 255 },
  password: { type: "string", required: true, trim: false, maxLength: 72 },
};

export const createBookingSchema: Schema = {
  roomId: { type: "uuid", required: true },
  checkIn: { type: "date", required: true },
  checkOut: { type: "date", required: true },
  guestCount: { type: "integer", required: true, min: 1, max: MAX_GUESTS },
};

export const updateBookingSchema: Schema = {
  checkIn: { type: "date" },
  checkOut: { type: "date" },
  guestCount: { type: "integer", min: 1, max: MAX_GUESTS },
};

export const createAccommodationSchema: Schema = {
  name: { type: "string", required: true, maxLength: 150 },
  description: { type: "string", allowEmpty: true, maxLength: 5000 },
  country: { type: "string", required: true, maxLength: 100 },
  city: { type: "string", required: true, maxLength: 100 },
  postalCode: { type: "string", required: true, maxLength: 20 },
  street: { type: "string", required: true, maxLength: 200 },
};

export const updateAccommodationSchema: Schema = {
  name: { type: "string", maxLength: 150 },
  description: { type: "string", allowEmpty: true, maxLength: 5000 },
  country: { type: "string", maxLength: 100 },
  city: { type: "string", maxLength: 100 },
  postalCode: { type: "string", maxLength: 20 },
  street: { type: "string", maxLength: 200 },
};

export const createRoomSchema: Schema = {
  roomNumber: { type: "string", required: true, maxLength: 20 },
  capacity: { type: "integer", required: true, min: 1, max: MAX_GUESTS },
  pricePerNight: { type: "integer", required: true, min: 1, max: MAX_PRICE_PER_NIGHT },
};

export const updateRoomSchema: Schema = {
  roomNumber: { type: "string", maxLength: 20 },
  capacity: { type: "integer", min: 1, max: MAX_GUESTS },
  pricePerNight: { type: "integer", min: 1, max: MAX_PRICE_PER_NIGHT },
};
