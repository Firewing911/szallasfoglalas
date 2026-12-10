import { Redis } from "ioredis";
import { logger } from "../logging/logger";

export class RedisCacheService {
  constructor(private readonly redis: Redis) { }

  async get<T>(key: string): Promise<T | null> {
    try {
      const value = await this.redis.get(key);
      return value === null ? null : (JSON.parse(value) as T);
    } catch (error) {
      this.logFailure("olvasás", key, error);
      return null;
    }
  }

  async set(key: string, value: unknown, ttlSeconds: number): Promise<void> {
    try {
      await this.redis.set(key, JSON.stringify(value), "EX", ttlSeconds);
    } catch (error) {
      this.logFailure("írás", key, error);
    }
  }

  async del(key: string): Promise<void> {
    try {
      await this.redis.del(key);
    } catch (error) {
      this.logFailure("törlés", key, error);
    }
  }

  async increment(key: string, windowSeconds: number): Promise<number | null> {
    try {
      const count = await this.redis.incr(key);
      if (count === 1 || (await this.redis.ttl(key)) === -1) {
        await this.redis.expire(key, windowSeconds);
      }
      return count;
    } catch (error) {
      this.logFailure("számláló", key, error);
      return null;
    }
  }

  async ttl(key: string): Promise<number> {
    try {
      return await this.redis.ttl(key);
    } catch (error) {
      this.logFailure("lejárat", key, error);
      return -1;
    }
  }

  private logFailure(operation: string, key: string, error: unknown): void {
    logger.warn(
      { key, reason: error instanceof Error ? error.message : "ismeretlen hiba" },
      `Redis ${operation} sikertelen`,
    );
  }
}
