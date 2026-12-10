import cors from "cors";
import express from "express";
import { env } from "./config/env";
import { Container } from "./container";
import { errorHandler, notFoundHandler } from "./api/middlewares/errorHandler";
import { requestLogger } from "./api/middlewares/requestLogger";
import { createAccommodationRoutes } from "./api/routes/accommodation.routes";
import { createAuthRoutes } from "./api/routes/auth.routes";
import { createBookingRoutes } from "./api/routes/booking.routes";

export function createApp(container: Container): express.Express {
  const app = express();
  app.disable("x-powered-by");

  app.use(requestLogger);
  app.use(cors({ origin: env.corsOrigin }));
  app.use(express.json());

  app.use("/api/v1", container.generalRateLimiter);
  app.use("/api/v1/auth", createAuthRoutes(container.authController, container.authRateLimiter));
  app.use("/api/v1/bookings", createBookingRoutes(container.bookingController));
  app.use("/api/v1/accommodations", createAccommodationRoutes(container.accommodationController));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
