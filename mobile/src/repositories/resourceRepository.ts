import { getCache } from "../storage/cacheStorage";
import { NetworkError } from "../api/client";

import * as resourceApi from "../api/resourceApi";

import { cachedRequest } from "./cachedRequest";

import type {
  CachedResult,
} from "./cachedRequest";

import {
  getSessionGeneration,
  assertCurrentSession,
} from "../utils/sessionGeneration";

import type {
  Resource,
  Availability,
} from "../types/api";

// Repozitorij za dostop do virov
export const resourceRepository = {

  // Pridobivanje aktualnega seznama virov
  async getAll(): Promise<Resource[]> {
    return resourceApi.getResources();
  },

  // Pridobivanje seznama virov s predpomnilnikom
  async getAllCached(
    userId: number,
  ): Promise<CachedResult<Resource[]>> {
    return cachedRequest(
      userId,
      "resources",
      () => resourceApi.getResources(),
    );
  },

  // Pridobivanje aktualnih podrobnosti vira
  async getById(
    resourceId: number,
  ): Promise<Resource> {
    return resourceApi.getResource(resourceId);
  },

  // Pridobivanje podrobnosti vira s predpomnilnikom
  async getByIdCached(
    userId: number,
    resourceId: number,
  ): Promise<CachedResult<Resource>> {

    // Generacija seje ob začetku operacije
    const generation = getSessionGeneration();

    try {
      const result = await cachedRequest(
        userId,
        `resource:${resourceId}`,
        () => resourceApi.getResource(resourceId),
      );

      assertCurrentSession(generation);

      return result;

    } catch (error) {
      // Zastarela operacija ne sme uporabiti predpomnilnika
      assertCurrentSession(generation);

      // Ob omrežni napaki preverimo še predpomnilnik seznama virov
      if (error instanceof NetworkError) {
        const cachedResources =
          await getCache<Resource[]>(
            userId,
            "resources",
            generation,
          ).catch(() => null);

        assertCurrentSession(generation);

        const resource = cachedResources?.data.find(
          (item) => item.id === resourceId,
        );

        if (cachedResources && resource) {
          return {
            data: resource,
            source: "cache",
            updatedAt: cachedResources.updatedAt,
          };
        }
      }

      throw error;
    }
  },

  // Razpoložljivost vedno pridobimo neposredno iz API-ja
  async getAvailability(
    resourceId: number,
    date: string,
  ): Promise<Availability> {
    return resourceApi.getAvailability(
      resourceId,
      date,
    );
  },
};