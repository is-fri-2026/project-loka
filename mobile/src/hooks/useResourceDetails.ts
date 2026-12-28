import {
  useState,
  useEffect,
  useCallback,
} from "react";

import { useAuth } from "../context/AuthContext";
import { useNetworkStatus } from "./useNetworkStatus";

import { resourceRepository } from "../repositories/resourceRepository";

import { ApiError, NetworkError } from "../api/client";

import type {
  Resource,
  Availability,
} from "../types/api";

// Pridobivanje podrobnosti in razpoložljivosti vira
export function useResourceDetails(
  resourceId: number,
  date: string,
) {
  const { user, isOfflineSession } = useAuth();
  const { isOffline } = useNetworkStatus();

  const userId = user?.id;

  const [resource, setResource] =
    useState<Resource | null>(null);

  const [availability, setAvailability] =
    useState<Availability | null>(null);

  const [isLoading, setIsLoading] =
    useState(true);

  const [
    isAvailabilityLoading,
    setIsAvailabilityLoading,
  ] = useState(true);

  const [resourceError, setResourceError] =
    useState<string | null>(null);

  const [
    availabilityError,
    setAvailabilityError,
  ] = useState<string | null>(null);

  // Podatki o predpomnilniku
  const [isCached, setIsCached] =
    useState(false);

  const [lastUpdated, setLastUpdated] =
    useState<string | null>(null);

  const [resourceAttempt, setResourceAttempt] =
    useState(0);

  const [
    availabilityAttempt,
    setAvailabilityAttempt,
  ] = useState(0);

  // Ponovno pridobivanje podrobnosti vira
  const loadResource = useCallback(() => {
    setResourceAttempt((previous) => previous + 1);
  }, []);

  // Ponovno pridobivanje razpoložljivosti
  const loadAvailability = useCallback(() => {
    setAvailabilityAttempt(
      (previous) => previous + 1,
    );
  }, []);

  // Pridobivanje osnovnih podatkov vira
  useEffect(() => {
    let cancelled = false;

    async function fetchResource() {
      setIsLoading(true);
      setResourceError(null);
      setResource(null);
      setIsCached(false);
      setLastUpdated(null);

      try {
        if (userId === undefined) {
          throw new ApiError(
            401,
            "Uporabnik ni prijavljen.",
          );
        }

        const result =
          await resourceRepository.getByIdCached(
            userId,
            resourceId,
          );

        if (!cancelled) {
          setResource(result.data);
          setIsCached(result.source === "cache");
          setLastUpdated(result.updatedAt);
        }

      } catch (error) {
        if (!cancelled) {
          setResourceError(
            error instanceof ApiError ||
            error instanceof NetworkError
              ? error.message
              : "Pridobivanje podatkov vira ni uspelo.",
          );
        }

      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    void fetchResource();

    return () => {
      cancelled = true;
    };
  }, [
    userId,
    resourceId,
    resourceAttempt,
    isOffline,
    isOfflineSession,
  ]);

  // Pridobivanje aktualne razpoložljivosti
  useEffect(() => {
    let cancelled = false;

    setAvailability(null);
    setAvailabilityError(null);

    // Razpoložljivosti brez povezave ne pridobivamo
    if (isOffline || isOfflineSession) {
      setIsAvailabilityLoading(false);

      setAvailabilityError(
        "Za preverjanje razpoložljivosti potrebuješ internetno povezavo.",
      );

      return;
    }

    async function fetchAvailability() {
      setIsAvailabilityLoading(true);

      try {
        const data =
          await resourceRepository.getAvailability(
            resourceId,
            date,
          );

        if (!cancelled) {
          setAvailability(data);
        }

      } catch (error) {
        if (!cancelled) {
          setAvailabilityError(
            error instanceof ApiError ||
            error instanceof NetworkError
              ? error.message
              : "Pridobivanje razpoložljivosti ni uspelo.",
          );
        }

      } finally {
        if (!cancelled) {
          setIsAvailabilityLoading(false);
        }
      }
    }

    void fetchAvailability();

    return () => {
      cancelled = true;
    };
  }, [
    resourceId,
    date,
    availabilityAttempt,
    isOffline,
    isOfflineSession,
  ]);

  return {
    resource,

    // Preprečevanje prikaza zastarele razpoložljivosti
    availability:
      !isOffline &&
      !isOfflineSession &&
      availability?.date === date &&
      availability.resource === resourceId
        ? availability
        : null,

    isLoading,
    isAvailabilityLoading,

    resourceError,
    availabilityError,

    isCached,
    lastUpdated,
    isOffline,

    loadResource,
    loadAvailability,
  };
}