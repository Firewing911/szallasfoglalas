import { RequestHandler } from "express";
import { ErrorDetail, NotFoundError, ValidationError } from "../../application/errors/AppError";

export type FieldType = "string" | "email" | "integer" | "date" | "uuid";

export interface FieldRule {
  type: FieldType;
  required?: boolean;
  trim?: boolean;
  allowEmpty?: boolean;
  minLength?: number;
  maxLength?: number;
  maxBytes?: number;
  min?: number;
  max?: number;
}

export type Schema = Record<string, FieldRule>;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function isValidDate(value: string): boolean {
  if (!DATE_REGEX.test(value)) {
    return false;
  }
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function checkField(rule: FieldRule, raw: unknown): { value?: unknown; error?: string } {
  if (rule.type === "integer") {
    if (typeof raw !== "number" || !Number.isInteger(raw)) {
      return { error: "Egész számot kell megadni." };
    }
    if (rule.min !== undefined && raw < rule.min) {
      return { error: `Az érték legalább ${rule.min} lehet.` };
    }
    if (rule.max !== undefined && raw > rule.max) {
      return { error: `Az érték legfeljebb ${rule.max} lehet.` };
    }
    return { value: raw };
  }

  if (typeof raw !== "string") {
    return { error: "Szöveget kell megadni." };
  }
  const value = rule.trim === false ? raw : raw.trim();

  if (value.length === 0 && !rule.allowEmpty) {
    return { error: "A mező nem lehet üres." };
  }
  if (rule.minLength !== undefined && value.length < rule.minLength) {
    return { error: `Legalább ${rule.minLength} karakter szükséges.` };
  }
  if (rule.maxLength !== undefined && value.length > rule.maxLength) {
    return { error: `Legfeljebb ${rule.maxLength} karakter lehet.` };
  }
  if (rule.maxBytes !== undefined && Buffer.byteLength(value, "utf8") > rule.maxBytes) {
    return { error: `Legfeljebb ${rule.maxBytes} bájt lehet (az ékezetes betű 2 bájt).` };
  }
  if (rule.type === "email" && !EMAIL_REGEX.test(value)) {
    return { error: "Érvényes email címet kell megadni." };
  }
  if (rule.type === "uuid" && !UUID_REGEX.test(value)) {
    return { error: "Érvényes azonosítót kell megadni." };
  }
  if (rule.type === "date" && !isValidDate(value)) {
    return { error: "A dátumot ÉÉÉÉ-HH-NN formátumban kell megadni." };
  }
  return { value };
}

export function validate(schema: Schema, options: { atLeastOne?: boolean } = {}): RequestHandler {
  return (req, _res, next) => {
    const body: unknown = req.body;
    if (typeof body !== "object" || body === null || Array.isArray(body)) {
      next(
        new ValidationError([
          { field: "body", message: "A kérés törzsének JSON objektumnak kell lennie." },
        ]),
      );
      return;
    }

    const source = body as Record<string, unknown>;
    const sanitized: Record<string, unknown> = {};
    const details: ErrorDetail[] = [];

    for (const [field, rule] of Object.entries(schema)) {
      const raw = source[field];
      if (raw === undefined || raw === null) {
        if (rule.required) {
          details.push({ field, message: "A mező megadása kötelező." });
        }
        continue;
      }
      const result = checkField(rule, raw);
      if (result.error) {
        details.push({ field, message: result.error });
      } else {
        sanitized[field] = result.value;
      }
    }

    if (details.length === 0 && options.atLeastOne && Object.keys(sanitized).length === 0) {
      details.push({ field: "body", message: "Legalább egy módosítandó mezőt meg kell adni." });
    }

    if (details.length > 0) {
      next(new ValidationError(details));
      return;
    }

    req.body = sanitized;
    next();
  };
}

export function validateUuidParams(...names: string[]): RequestHandler {
  return (req, _res, next) => {
    for (const name of names) {
      if (!UUID_REGEX.test(String(req.params[name]) ?? "")) {
        next(new NotFoundError());
        return;
      }
    }
    next();
  };
}
