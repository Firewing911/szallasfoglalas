import { Router } from "express";
import { BookingController } from "../controllers/BookingController";
import { asyncHandler } from "../middlewares/asyncHandler";
import { authMiddleware } from "../middlewares/auth";
import { validate, validateUuidParams } from "../middlewares/validate";
import { createBookingSchema, updateBookingSchema } from "../validation/schemas";

export function createBookingRoutes(controller: BookingController): Router {
  const router = Router();

  router.use(authMiddleware);

  router.get("/", asyncHandler(controller.list));
  router.get("/:id", validateUuidParams("id"), asyncHandler(controller.getById));
  router.post("/", validate(createBookingSchema), asyncHandler(controller.create));
  router.patch(
    "/:id",
    validateUuidParams("id"),
    validate(updateBookingSchema, { atLeastOne: true }),
    asyncHandler(controller.update),
  );
  router.delete("/:id", validateUuidParams("id"), asyncHandler(controller.cancel));

  return router;
}
