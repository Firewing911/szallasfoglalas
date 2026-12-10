import { RequestHandler } from "express";
import { AppError } from "../../application/errors/AppError";
import { RedisCacheService } from "../../infrastructure/cache/RedisCacheService";

export interface RateLimitOptions {
  keyPrefix: string;
  windowSeconds: number;
  max: number;
}

export function createRateLimiter(
  cache: RedisCacheService,
  options: RateLimitOptions,
): RequestHandler {
  return async (req, res, next) => {
    try {
      const key = `ratelimit:${options.keyPrefix}:${req.ip ?? "ismeretlen"}`;
      const count = await cache.increment(key, options.windowSeconds);

      if (count !== null && count > options.max) {
        const ttl = await cache.ttl(key);
        res.setHeader("Retry-After", String(ttl > 0 ? ttl : options.windowSeconds));
        next(new AppError(429, "RATE_LIMITED", "Túl sok kérés, próbáld újra később."));
        return;
      }
      next();
    } catch (error) {
      next(error);
    }
  };
}
