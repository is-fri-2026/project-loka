import {
  useState,
  useEffect,
  useCallback,
  useRef,
} from "react";

import { useAuth } from "../context/AuthContext";

import { resourceRepository } from "../repositories/resourceRepository";

import { ApiError, NetworkError } from "../api/client";

import type { Resource } from "../types/api";

// Pridobivanje virov s podporo lokalnega predpomnilnika
export function useResources() {
  const { user } = useAuth();

  const userId = user?.id;

  const [resources, setResources] =
    useState<Resource[]>([]);

  const [isLoading, setIsLoading] =
    useState(true);

  const [isRefreshing, setIsRefreshing] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  // Podatki o izvoru in času pridobivanja podatkov
  const [isCached, setIsCached] =
    useState(false);

  const [lastUpdated, setLastUpdated] =
    useState<string | null>(null);

  // Preprečevanje uporabe zastarelih odgovorov
  const requestIdRef = useRef(0);

  // Pridobivanje virov
  const loadResources = useCallback(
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

        // Pridobivanje podatkov iz API-ja ali predpomnilnika
        const result =
          await resourceRepository.getAllCached(userId);

        if (requestId !== requestIdRef.current) {
          return;
        }

        setResources(result.data);
        setIsCached(result.source === "cache");
        setLastUpdated(result.updatedAt);

      } catch (error) {
        if (requestId !== requestIdRef.current) {
          return;
        }

        // Ob napaki dovoljenj ne prikazujemo starih podatkov
        if (
          error instanceof ApiError &&
          (error.status === 401 || error.status === 403)
        ) {
          setResources([]);
          setIsCached(false);
          setLastUpdated(null);
        }

        if (
          error instanceof ApiError ||
          error instanceof NetworkError
        ) {
          setError(error.message);
        } else {
          setError(
            "Pridobivanje virov ni uspelo.",
          );
        }

      } finally {
        if (requestId === requestIdRef.current) {
          setIsLoading(false);
          setIsRefreshing(false);
        }
      }
    },
    [userId],
  );

  // Pridobivanje virov ob odprtju zaslona
  useEffect(() => {
    setResources([]);
    setIsCached(false);
    setLastUpdated(null);

    void loadResources();

    return () => {
      requestIdRef.current += 1;
    };
  }, [loadResources]);

  // Ročno osveževanje seznama
  function refreshResources(): Promise<void> {
    return loadResources(true);
  }

  return {
    resources,
    isLoading,
    isRefreshing,
    error,

    isCached,
    lastUpdated,

    loadResources,
    refreshResources,
  };
}