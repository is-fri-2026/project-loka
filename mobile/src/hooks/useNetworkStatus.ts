import { useState, useEffect } from "react";

import {
  subscribeToNetworkStatus,
} from "../utils/networkStatus";

import type {
  NetworkStatus,
} from "../utils/networkStatus";

// Spremljanje internetne povezave v uporabniškem vmesniku
export function useNetworkStatus() {
  const [status, setStatus] =
    useState<NetworkStatus>("unknown");

  useEffect(() => {
    // Naročanje na spremembe internetne povezave
    const unsubscribe = subscribeToNetworkStatus(
      (newStatus) => {
        setStatus(newStatus);
      },
    );

    // Odstranitev poslušalca ob odstranitvi komponente
    return () => {
      unsubscribe();
    };
  }, []);

  return {
    status,
    isOnline: status === "online",
    isOffline: status === "offline",
    isUnknown: status === "unknown",
  };
}