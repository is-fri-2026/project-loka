import { useEffect, useRef } from "react";

import { useIsFocused } from "@react-navigation/native";

import { useNetworkStatus } from "./useNetworkStatus";
import { useAuth } from "../context/AuthContext";

// Samodejno osveževanje podatkov ob ponovni povezavi
export function useRefreshOnReconnect(
  refresh: () => Promise<void>,
  enabled = true,
): void {
  const { status } = useNetworkStatus();

  const { isOfflineSession } = useAuth();

  const isFocused = useIsFocused();

  const wasOfflineRef = useRef(false);

  const refreshRef = useRef(refresh);

  // Ohranjanje aktualne funkcije za osveževanje
  useEffect(() => {
    refreshRef.current = refresh;
  }, [refresh]);

  useEffect(() => {
    // Zaznavanje izgube povezave
    if (status === "offline" || isOfflineSession) {
      wasOfflineRef.current = true;
      return;
    }

    // Osveževanje po ponovni vzpostavitvi povezave
    if (
      status === "online" &&
      wasOfflineRef.current &&
      !isOfflineSession &&
      isFocused &&
      enabled
    ) {
      wasOfflineRef.current = false;

      void refreshRef.current();
    }
  }, [
    status,
    isOfflineSession,
    isFocused,
    enabled,
  ]);
}