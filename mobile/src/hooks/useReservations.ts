import {
  useState,
  useCallback,
  useRef,
} from "react";

import { useFocusEffect } from "@react-navigation/native";

import { useAuth } from "../context/AuthContext";

import { reservationRepository } from "../repositories/reservationRepository";
import { resourceRepository } from "../repositories/resourceRepository";

import { ApiError, NetworkError } from "../api/client";

import type {
  Reservation,
  Resource,
} from "../types/api";

// Rezervacija skupaj s podatki pripadajočega vira
export interface ReservationWithResource
  extends Reservation {
  resourceDetails: Resource | null;
}

// Pridobivanje rezervacij s podporo predpomnilnika
export function useReservations() {
  const { user } = useAuth();

  const userId = user?.id;

  const [reservations, setReservations] =
    useState<ReservationWithResource[]>([]);

  const [isLoading, setIsLoading] =
    useState(true);

  const [isRefreshing, setIsRefreshing] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  // Podatki o predpomnilniku
  const [isCached, setIsCached] =
    useState(false);

  const [lastUpdated, setLastUpdated] =
    useState<string | null>(null);

  // Preprečevanje uporabe zastarelih odgovorov
  const requestIdRef = useRef(0);

  const hasLoadedRef = useRef(false);

  // Pridobivanje rezervacij in pripadajočih virov
  const loadReservations = useCallback(
    async (refresh = false): Promise<void> => {
      const requestId = ++requestIdRef.current;

      setError(null);
      setIsLoading(!refresh);
      setIsRefreshing(refresh);

      try {
        if (userId === undefined) {
          throw new ApiError(
            401,
            "Uporabnik ni prijavljen.",
          );
        }

        // Sočasno pridobivanje rezervacij in virov
        const [
          reservationResult,
          resourceResult,
        ] = await Promise.all([
          reservationRepository.getAllCached(userId),
          resourceRepository.getAllCached(userId),
        ]);

        if (requestId !== requestIdRef.current) {
          return;
        }

        // Preslikava virov glede na njihov ID
        const resourceMap = new Map<number, Resource>(
          resourceResult.data.map(
            (resource) => [resource.id, resource],
          ),
        );

        // Združevanje rezervacij s podatki virov
        const combinedData =
          reservationResult.data.map(
            (reservation): ReservationWithResource => ({
              ...reservation,
              resourceDetails:
                resourceMap.get(reservation.resource) ??
                null,
            }),
          );

        setReservations(combinedData);

        // Podatki niso v celoti aktualni, če je bil
        // uporabljen katerikoli predpomnilnik
        setIsCached(
          reservationResult.source === "cache" ||
          resourceResult.source === "cache",
        );

        // Uporabimo starejši čas sinhronizacije
        const oldestUpdate =
          Date.parse(reservationResult.updatedAt) <=
          Date.parse(resourceResult.updatedAt)
            ? reservationResult.updatedAt
            : resourceResult.updatedAt;

        setLastUpdated(oldestUpdate);

        hasLoadedRef.current = true;

      } catch (error) {
        if (requestId !== requestIdRef.current) {
          return;
        }

        // Ob napaki dovoljenj odstranimo stare podatke
        if (
          error instanceof ApiError &&
          (error.status === 401 || error.status === 403)
        ) {
          setReservations([]);
          setIsCached(false);
          setLastUpdated(null);

          hasLoadedRef.current = false;
        }

        setError(
          error instanceof ApiError ||
          error instanceof NetworkError
            ? error.message
            : "Pridobivanje rezervacij ni uspelo.",
        );

      } finally {
        if (requestId === requestIdRef.current) {
          setIsLoading(false);
          setIsRefreshing(false);
        }
      }
    },
    [userId],
  );

  // Osveževanje ob ponovnem odprtju zaslona
  useFocusEffect(
    useCallback(() => {
      void loadReservations(hasLoadedRef.current);

      return () => {
        requestIdRef.current += 1;
      };
    }, [loadReservations]),
  );

  // Ročno osveževanje rezervacij
  function refreshReservations(): Promise<void> {
    return loadReservations(true);
  }

  return {
    reservations,
    isLoading,
    isRefreshing,
    error,

    isCached,
    lastUpdated,

    loadReservations,
    refreshReservations,
  };
}