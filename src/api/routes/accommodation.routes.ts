import { Router } from "express";
import { AccommodationController } from "../controllers/AccommodationController";
import { asyncHandler } from "../middlewares/asyncHandler";
import { authMiddleware, requireAdmin } from "../middlewares/auth";
import { validate, validateUuidParams } from "../middlewares/validate";
import {
  createAccommodationSchema,
  createRoomSchema,
  updateAccommodationSchema,
  updateRoomSchema,
} from "../validation/schemas";

export function createAccommodationRoutes(controller: AccommodationController): Router {
  const router = Router();

  router.get("/", asyncHandler(controller.list));

  router.get("/geocode", authMiddleware, requireAdmin, asyncHandler(controller.geocode));

  router.get("/:id", validateUuidParams("id"), asyncHandler(controller.getById));

  router.post(
    "/",
    authMiddleware,
    requireAdmin,
    validate(createAccommodationSchema),
    asyncHandler(controller.create),
  );
  router.patch(
    "/:id",
    authMiddleware,
    requireAdmin,
    validateUuidParams("id"),
    validate(updateAccommodationSchema, { atLeastOne: true }),
    asyncHandler(controller.update),
  );
  router.delete(
    "/:id",
    authMiddleware,
    requireAdmin,
    validateUuidParams("id"),
    asyncHandler(controller.remove),
  );

  router.post(
    "/:id/rooms",
    authMiddleware,
    requireAdmin,
    validateUuidParams("id"),
    validate(createRoomSchema),
    asyncHandler(controller.addRoom),
  );
  router.patch(
    "/:id/rooms/:roomId",
    authMiddleware,
    requireAdmin,
    validateUuidParams("id", "roomId"),
    validate(updateRoomSchema, { atLeastOne: true }),
    asyncHandler(controller.updateRoom),
  );
  router.delete(
    "/:id/rooms/:roomId",
    authMiddleware,
    requireAdmin,
    validateUuidParams("id", "roomId"),
    asyncHandler(controller.removeRoom),
  );

  return router;
}
