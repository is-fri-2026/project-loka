import { useState, useRef } from "react";

import { reservationRepository } from "../repositories/reservationRepository";
import { ApiError, NetworkError } from "../api/client";

import type { Reservation } from "../types/api";

// Upravljanje preklica rezervacije
export function useCancelReservation() {
  const [cancellingId, setCancellingId] =
    useState<number | null>(null);

  const [error, setError] =
    useState<string | null>(null);

  // Preprečevanje sočasnega preklica rezervacij
  const cancellingRef = useRef(false);

  async function cancelReservation(
    reservationId: number,
  ): Promise<Reservation | null> {
    if (cancellingRef.current) {
      return null;
    }

    cancellingRef.current = true;

    setCancellingId(reservationId);
    setError(null);

    try {
      const reservation =
        await reservationRepository.cancel(reservationId);

      return reservation;

    } catch (error) {
      if (error instanceof NetworkError) {
        setError(
          `${error.message} Pred ponovnim poskusom osveži seznam rezervacij.`,
        );

      } else if (error instanceof ApiError) {
        if (error.status === 400) {
          setError(extractValidationError(error.data));

        } else if (error.status === 401) {
          setError(
            "Seja je potekla. Ponovno se prijavi.",
          );

        } else if (error.status === 403) {
          setError(
            "Nimaš dovoljenja za preklic te rezervacije.",
          );

        } else if (error.status === 404) {
          setError(
            "Rezervacija ni bila najdena.",
          );

        } else {
          setError(error.message);
        }

      } else {
        setError(
          "Pri preklicu rezervacije je prišlo do napake.",
        );
      }

      return null;

    } finally {
      cancellingRef.current = false;
      setCancellingId(null);
    }
  }

  // Ponastavitev sporočila o napaki
  function clearError() {
    setError(null);
  }

  return {
    cancelReservation,
    cancellingId,
    isCancelling: cancellingId !== null,
    error,
    clearError,
  };
}

// Pridobivanje sporočil iz validacijskih napak zaledja
function extractValidationError(data: unknown): string {
  const messages: string[] = [];

  function collectMessages(value: unknown): void {
    if (typeof value === "string") {
      messages.push(value);

    } else if (Array.isArray(value)) {
      value.forEach(collectMessages);

    } else if (value !== null && typeof value === "object") {
      Object.values(value).forEach(collectMessages);
    }
  }

  collectMessages(data);

  return messages.length > 0
    ? messages.join("\n")
    : "Rezervacije ni mogoče preklicati.";
}