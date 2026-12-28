import {
  saveCache,
  getCache,
} from "../storage/cacheStorage";

import {
  getNetworkStatus,
} from "../utils/networkStatus";

import { NetworkError } from "../api/client";

import {
  getSessionGeneration,
  assertCurrentSession,
} from "../utils/sessionGeneration";

// Rezultat pridobivanja podatkov
export interface CachedResult<T> {
  data: T;
  source: "network" | "cache";
  updatedAt: string;
}

// Pridobivanje podatkov po strategiji network-first
export async function cachedRequest<T>(
  userId: number,
  key: string,
  fetchData: () => Promise<T>,
): Promise<CachedResult<T>> {

  // Generacija seje ob začetku operacije
  const generation = getSessionGeneration();

  // Branje lokalno shranjenih podatkov
  async function readCachedData():
    Promise<CachedResult<T> | null> {
    try {
      const cached = await getCache<T>(
        userId,
        key,
        generation,
      );

      assertCurrentSession(generation);

      if (!cached) {
        return null;
      }

      return {
        data: cached.data,
        source: "cache",
        updatedAt: cached.updatedAt,
      };

    } catch {
      // Spremembe seje ne prikrivamo
      assertCurrentSession(generation);

      return null;
    }
  }

  // Preverjanje internetne povezave
  const networkStatus =
    await getNetworkStatus().catch(
      () => "unknown" as const,
    );

  assertCurrentSession(generation);

  // Če povezava ni na voljo, uporabimo predpomnilnik
  if (networkStatus === "offline") {
    const cached = await readCachedData();

    assertCurrentSession(generation);

    if (cached) {
      return cached;
    }

    throw new NetworkError(
      "Internetna povezava ni na voljo in podatki še niso lokalno shranjeni.",
    );
  }

  try {
    // Pridobivanje aktualnih podatkov iz API-ja
    const data = await fetchData();

    assertCurrentSession(generation);

    const updatedAt = new Date().toISOString();

    // Napaka pri lokalnem shranjevanju ne sme
    // preprečiti prikaza uspešno pridobljenih podatkov
    try {
      await saveCache(
        userId,
        key,
        data,
        updatedAt,
        generation,
      );

    } catch (error) {
      assertCurrentSession(generation);

      console.warn(
        "Shranjevanje podatkov v predpomnilnik ni uspelo.",
        error,
      );
    }

    assertCurrentSession(generation);

    return {
      data,
      source: "network",
      updatedAt,
    };

  } catch (error) {
    assertCurrentSession(generation);

    // Predpomnilnik uporabimo samo ob omrežni napaki
    if (error instanceof NetworkError) {
      const cached = await readCachedData();

      assertCurrentSession(generation);

      if (cached) {
        return cached;
      }
    }

    // Napak API-ja ne prikrivamo s predpomnilnikom
    throw error;
  }
}