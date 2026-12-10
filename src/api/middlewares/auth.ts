import { RequestHandler } from "express";
import jwt from "jsonwebtoken";
import { env } from "../../config/env";
import { ForbiddenError, UnauthorizedError } from "../../application/errors/AppError";
import { Role } from "../../domain/entities/Guest";

export const authMiddleware: RequestHandler = (req, _res, next) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    next(new UnauthorizedError("Hiányzó hitelesítési token."));
    return;
  }

  try {
    const payload = jwt.verify(header.slice("Bearer ".length), env.jwtSecret, {
      algorithms: ["HS256"],
    });
    if (
      typeof payload === "string" ||
      typeof payload.sub !== "string" ||
      (payload.role !== Role.USER && payload.role !== Role.ADMIN)
    ) {
      throw new Error("Érvénytelen token tartalom");
    }
    req.user = { id: payload.sub, role: payload.role as Role };
    next();
  } catch {
    next(new UnauthorizedError("Érvénytelen vagy lejárt token."));
  }
};

export const requireAdmin: RequestHandler = (req, _res, next) => {
  if (req.user?.role !== Role.ADMIN) {
    next(new ForbiddenError("Ehhez a művelethez ADMIN szerepkör szükséges."));
    return;
  }
  next();
};
