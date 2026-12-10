import { env } from "../../config/env";
import { GeocodeResponseDto } from "../../application/dtos/accommodation.dto";
import { ExternalServiceError, NotFoundError } from "../../application/errors/AppError";
import { RedisCacheService } from "../../infrastructure/cache/RedisCacheService";
import { logger } from "../../infrastructure/logging/logger";

interface NominatimResult {
  lat: string;
  lon: string;
  display_name: string;
}

const REQUEST_TIMEOUT_MS = 5000;

export class GeocodingClient {
  constructor(private readonly cache: RedisCacheService) { }

  async geocode(address: string): Promise<GeocodeResponseDto> {
    const normalized = address.trim().replace(/\s+/g, " ").toLowerCase();
    const cacheKey = `geocode:${normalized}`;

    const cached = await this.cache.get<GeocodeResponseDto>(cacheKey);
    if (cached) {
      return cached;
    }

    const url = new URL("/search", env.nominatim.url);
    url.searchParams.set("q", address);
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("limit", "1");

    const response = await fetch(url, {
      headers: { "User-Agent": env.nominatim.userAgent, Accept: "application/json" },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    }).catch((error: unknown) => {
      logger.warn(
        { reason: error instanceof Error ? error.message : "ismeretlen hiba" },
        "Az OpenStreetMap hívása sikertelen",
      );
      throw new ExternalServiceError("Az OpenStreetMap szolgáltatás jelenleg nem érhető el.");
    });

    if (!response.ok) {
      logger.warn({ status: response.status }, "Az OpenStreetMap hibával válaszolt");
      throw new ExternalServiceError(`Az OpenStreetMap hibával válaszolt (${response.status}).`);
    }

    const results = (await response.json().catch(() => null)) as NominatimResult[] | null;
    if (!Array.isArray(results)) {
      throw new ExternalServiceError("Az OpenStreetMap válasza nem értelmezhető.");
    }
    if (results.length === 0) {
      throw new NotFoundError("A megadott címhez nem található koordináta.");
    }

    const latitude = Number.parseFloat(results[0].lat);
    const longitude = Number.parseFloat(results[0].lon);
    if (Number.isNaN(latitude) || Number.isNaN(longitude)) {
      throw new ExternalServiceError("Az OpenStreetMap válasza nem értelmezhető.");
    }

    const result: GeocodeResponseDto = {
      latitude,
      longitude,
      displayName: results[0].display_name,
    };
    await this.cache.set(cacheKey, result, env.geocodeCacheTtlSeconds);
    return result;
  }
}
