import "reflect-metadata";
import { Redis } from "ioredis";
import { createApp } from "./app";
import { env } from "./config/env";
import { createContainer } from "./container";
import { AppDataSource } from "./infrastructure/database/AppDataSource";
import { seedTestData } from "./infrastructure/database/seed";
import { logger } from "./infrastructure/logging/logger";

async function main(): Promise<void> {
  await AppDataSource.initialize();
  logger.info("Az adatbázis-kapcsolat kész");

  const redis = new Redis({
    host: env.redis.host,
    port: env.redis.port,
    maxRetriesPerRequest: 1,
    enableOfflineQueue: false,
    retryStrategy: (attempt) => Math.min(attempt * 200, 2000),
  });
  redis.on("error", (error: Error) => {
    logger.warn({ reason: error.message }, "Redis hiba");
  });

  const container = createContainer(AppDataSource, redis);

  if (env.nodeEnv !== "production") {
    await seedTestData(AppDataSource);
  }

  const app = createApp(container);
  const server = app.listen(env.port, () => {
    logger.info({ port: env.port }, "A szerver elindult");
  });

  const shutdown = (signal: string): void => {
    logger.info({ signal }, "Leállítás");
    server.close(() => {
      redis
        .quit()
        .catch(() => undefined)
        .then(() => AppDataSource.destroy())
        .finally(() => process.exit(0));
    });
    setTimeout(() => process.exit(1), 10_000).unref();
  };
  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

main().catch((error: unknown) => {
  logger.fatal(
    { reason: error instanceof Error ? error.message : String(error) },
    "Az alkalmazás indítása sikertelen",
  );
  process.exit(1);
});
