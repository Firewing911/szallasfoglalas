import { ErrorRequestHandler, RequestHandler, Response } from "express";
import { AppError, ErrorDetail, NotFoundError } from "../../application/errors/AppError";
import { DomainValidationError } from "../../domain/errors/DomainValidationError";
import {
  PG_FOREIGN_KEY_VIOLATION,
  PG_UNIQUE_VIOLATION,
  hasPgErrorCode,
} from "../../infrastructure/database/pgErrors";
import { logger } from "../../infrastructure/logging/logger";

function sendError(
  res: Response,
  status: number,
  code: string,
  message: string,
  details?: ErrorDetail[],
): void {
  const error: { code: string; message: string; details?: ErrorDetail[] } = { code, message };
  if (details && details.length > 0) {
    error.details = details;
  }
  res.status(status).json({ error });
}

export const notFoundHandler: RequestHandler = (_req, _res, next) => {
  next(new NotFoundError("A kért végpont nem található."));
};

export const errorHandler: ErrorRequestHandler = (err, _req, res, next) => {
  if (res.headersSent) {
    next(err);
    return;
  }

  if (err instanceof AppError) {
    if (err.statusCode >= 500) {
      logger.warn({ code: err.code, reason: err.message }, "Szerveroldali hiba");
    }
    sendError(res, err.statusCode, err.code, err.message, err.details);
    return;
  }

  if (err instanceof DomainValidationError) {
    sendError(res, 400, "VALIDATION_ERROR", "A kérés hibás adatokat tartalmaz.", [
      { field: err.field ?? "body", message: err.message },
    ]);
    return;
  }

  if (
    typeof err === "object" &&
    err !== null &&
    (err as { type?: string }).type === "entity.parse.failed"
  ) {
    sendError(res, 400, "VALIDATION_ERROR", "A kérés törzse érvénytelen JSON.");
    return;
  }

  if (
    typeof err === "object" &&
    err !== null &&
    (err as { type?: string }).type === "entity.too.large"
  ) {
    sendError(res, 400, "VALIDATION_ERROR", "A kérés törzse túl nagy.");
    return;
  }

  if (hasPgErrorCode(err, PG_UNIQUE_VIOLATION) || hasPgErrorCode(err, PG_FOREIGN_KEY_VIOLATION)) {
    sendError(res, 409, "CONFLICT", "A művelet ütközik a meglévő adatokkal.");
    return;
  }

  logger.error(
    {
      name: err instanceof Error ? err.name : "ismeretlen",
      reason: err instanceof Error ? err.message : String(err),
      stack: err instanceof Error ? err.stack : undefined,
    },
    "Váratlan hiba",
  );
  sendError(res, 500, "INTERNAL_ERROR", "Váratlan hiba történt.");
};
