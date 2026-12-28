import { useState, useRef } from "react";

import { reservationRepository } from "../repositories/reservationRepository";
import { ApiError, NetworkError } from "../api/client";

import type {
  Reservation,
  ReservationCreate,
} from "../types/api";

// Upravljanje ustvarjanja nove rezervacije
export function useCreateReservation() {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [error, setError] = useState<string | null>(null);

  // Preprečevanje sočasne oddaje več zahtev
  const submittingRef = useRef(false);

  async function createReservation(
    data: ReservationCreate,
  ): Promise<Reservation | null> {
    if (submittingRef.current) {
      return null;
    }

    submittingRef.current = true;

    setIsSubmitting(true);
    setError(null);

    try {
      const reservation =
        await reservationRepository.create(data);

      return reservation;

    } catch (error) {
      if (error instanceof NetworkError) {
        setError(
          `${error.message} Pred ponovnim poskusom preveri seznam rezervacij.`,
        );

      } else if (error instanceof ApiError) {
        if (error.status === 400) {
          setError(
            extractValidationError(error.data),
          );

        } else if (error.status === 401) {
          setError(
            "Seja je potekla. Ponovno se prijavi.",
          );

        } else if (error.status === 403) {
          setError(
            "Nimaš dovoljenja za ustvarjanje rezervacije.",
          );

        } else if (error.status === 404) {
          setError(
            "Izbrani vir ni več na voljo.",
          );

        } else {
          setError(error.message);
        }

      } else {
        setError(
          "Pri ustvarjanju rezervacije je prišlo do napake.",
        );
      }

      return null;

    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  // Ponastavitev sporočila o napaki
  function clearError() {
    setError(null);
  }

  return {
    createReservation,
    isSubmitting,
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
    : "Rezervacije ni mogoče ustvariti. Preveri izbrani termin.";
}