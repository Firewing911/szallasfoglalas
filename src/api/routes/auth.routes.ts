import { RequestHandler, Router } from "express";
import { AuthController } from "../controllers/AuthController";
import { asyncHandler } from "../middlewares/asyncHandler";
import { authMiddleware } from "../middlewares/auth";
import { validate } from "../middlewares/validate";
import { loginSchema, registerSchema } from "../validation/schemas";

export function createAuthRoutes(controller: AuthController, authLimiter: RequestHandler): Router {
  const router = Router();

  router.post(
    "/register",
    authLimiter,
    validate(registerSchema),
    asyncHandler(controller.register),
  );
  router.post("/login", authLimiter, validate(loginSchema), asyncHandler(controller.login));
  router.get("/me", authMiddleware, asyncHandler(controller.me));

  return router;
}
