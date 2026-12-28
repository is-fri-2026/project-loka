import AsyncStorage from
  "@react-native-async-storage/async-storage";

import {
  getSessionGeneration,
  assertCurrentSession,
} from "../utils/sessionGeneration";

// Predpona vseh ključev predpomnilnika aplikacije
const CACHE_PREFIX = "dombook_cache:";

// Čakalna vrsta operacij nad predpomnilnikom
let cacheOperationQueue: Promise<void> =
  Promise.resolve();

// Zaporedno izvajanje operacij nad predpomnilnikom
function enqueueCacheOperation<T>(
  operation: () => Promise<T>,
): Promise<T> {
  const result = cacheOperationQueue.then(operation);

  cacheOperationQueue = result.then(
    () => undefined,
    () => undefined,
  );

  return result;
}

// Podatki skupaj s časom shranjevanja
export interface CacheEntry<T> {
  data: T;
  updatedAt: string;
}

// Sestavljanje ključa glede na uporabnika in vrsto podatkov
function getCacheKey(
  userId: number,
  key: string,
): string {
  return `${CACHE_PREFIX}${userId}:${key}`;
}

// Shranjevanje podatkov v predpomnilnik
export function saveCache<T>(
  userId: number,
  key: string,
  data: T,
  updatedAt: string = new Date().toISOString(),
  generation = getSessionGeneration(),
): Promise<void> {
  return enqueueCacheOperation(async () => {
    assertCurrentSession(generation);

    const entry: CacheEntry<T> = {
      data,
      updatedAt,
    };

    await AsyncStorage.setItem(
      getCacheKey(userId, key),
      JSON.stringify(entry),
    );

    assertCurrentSession(generation);
  });
}

// Branje podatkov iz lokalnega predpomnilnika
export function getCache<T>(
  userId: number,
  key: string,
  generation = getSessionGeneration(),
): Promise<CacheEntry<T> | null> {
  return enqueueCacheOperation(async () => {
    assertCurrentSession(generation);

    const value = await AsyncStorage.getItem(
      getCacheKey(userId, key),
    );

    assertCurrentSession(generation);

    if (value === null) {
      return null;
    }

    try {
      const entry = JSON.parse(value) as CacheEntry<T>;

      if (
        entry === null ||
        typeof entry !== "object" ||
        !("data" in entry) ||
        typeof entry.updatedAt !== "string" ||
        !Number.isFinite(Date.parse(entry.updatedAt))
      ) {
        return null;
      }

      return entry;

    } catch {
      // Poškodovanih podatkov ne uporabimo
      return null;
    }
  });
}

// Odstranjevanje posameznega zapisa
export function removeCache(
  userId: number,
  key: string,
  generation = getSessionGeneration(),
): Promise<void> {
  return enqueueCacheOperation(async () => {
    assertCurrentSession(generation);

    await AsyncStorage.removeItem(
      getCacheKey(userId, key),
    );

    assertCurrentSession(generation);
  });
}

// Odstranjevanje vseh podatkov določenega uporabnika
export function clearUserCache(
  userId: number,
  generation = getSessionGeneration(),
): Promise<void> {
  return enqueueCacheOperation(async () => {
    assertCurrentSession(generation);

    const keys = await AsyncStorage.getAllKeys();

    assertCurrentSession(generation);

    const userPrefix =
      `${CACHE_PREFIX}${userId}:`;

    const userKeys = keys.filter(
      (key) => key.startsWith(userPrefix),
    );

    if (userKeys.length > 0) {
      await AsyncStorage.multiRemove(userKeys);
    }

    assertCurrentSession(generation);
  });
}

// Odstranjevanje celotnega predpomnilnika DomBook
export function clearAllCache(
  generation = getSessionGeneration(),
): Promise<void> {
  return enqueueCacheOperation(async () => {
    assertCurrentSession(generation);

    const keys = await AsyncStorage.getAllKeys();

    assertCurrentSession(generation);

    const cacheKeys = keys.filter(
      (key) => key.startsWith(CACHE_PREFIX),
    );

    if (cacheKeys.length > 0) {
      await AsyncStorage.multiRemove(cacheKeys);
    }

    assertCurrentSession(generation);
  });
}