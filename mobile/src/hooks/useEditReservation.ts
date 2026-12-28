import {
  useState,
  useEffect,
  useCallback,
} from "react";

import { useAuth } from "../context/AuthContext";
import { useNetworkStatus } from "./useNetworkStatus";

import { reservationRepository } from "../repositories/reservationRepository";
import { resourceRepository } from "../repositories/resourceRepository";

import { ApiError, NetworkError } from "../api/client";

import { getDateFromDateTime } from "../utils/dateUtils";

import type {
  Reservation,
  Resource,
  Availability,
  AvailabilitySlot,
} from "../types/api";

// Pridobivanje podatkov za urejanje rezervacije
export function useEditReservation(
  reservationId: number,
) {
  const { isOfflineSession } = useAuth();
  const { isOffline } = useNetworkStatus();

  const isReadOnly = isOffline || isOfflineSession;

  const [reservation, setReservation] =
    useState<Reservation | null>(null);

  const [resources, setResources] =
    useState<Resource[]>([]);

  const [availability, setAvailability] =
    useState<Availability | null>(null);

  const [selectedResourceId, setSelectedResourceId] =
    useState<number | null>(null);

  const [selectedDate, setSelectedDate] =
    useState("");

  const [selectedSlot, setSelectedSlot] =
    useState<string | null>(null);

  const [isLoading, setIsLoading] =
    useState(true);

  const [
    isAvailabilityLoading,
    setIsAvailabilityLoading,
  ] = useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const [availabilityError, setAvailabilityError] =
    useState<string | null>(null);

  const [dataAttempt, setDataAttempt] =
    useState(0);

  const [availabilityAttempt, setAvailabilityAttempt] =
    useState(0);

  // Ponovno pridobivanje osnovnih podatkov
  const loadData = useCallback(() => {
    setDataAttempt((previous) => previous + 1);
  }, []);

  // Ponovno pridobivanje razpoložljivosti
  const loadAvailability = useCallback(() => {
    setAvailabilityAttempt(
      (previous) => previous + 1,
    );
  }, []);

  // Pridobivanje rezervacije in seznama virov
  useEffect(() => {
    let cancelled = false;

    async function fetchData() {
      setIsLoading(true);
      setError(null);

      setReservation(null);
      setResources([]);
      setAvailability(null);

      setSelectedResourceId(null);
      setSelectedDate("");
      setSelectedSlot(null);

      try {
        const [
          reservationData,
          resourceData,
        ] = await Promise.all([
          reservationRepository.getById(reservationId),
          resourceRepository.getAll(),
        ]);

        if (cancelled) {
          return;
        }

        setReservation(reservationData);
        setResources(resourceData);

        setSelectedResourceId(
          reservationData.resource,
        );

        setSelectedDate(
          getDateFromDateTime(reservationData.start),
        );

        setSelectedSlot(reservationData.start);

      } catch (error) {
        if (!cancelled) {
          setError(
            error instanceof ApiError ||
            error instanceof NetworkError
              ? error.message
              : "Pridobivanje rezervacije ni uspelo.",
          );
        }

      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    void fetchData();

    return () => {
      cancelled = true;
    };
  }, [reservationId, dataAttempt]);

  // Pridobivanje aktualne razpoložljivosti
  useEffect(() => {
    let cancelled = false;

    setAvailability(null);
    setAvailabilityError(null);

    // Odstranitev zastarelih terminov ob izgubi povezave
    if (isReadOnly) {
      setIsAvailabilityLoading(false);

      setSelectedSlot(null);

      setAvailabilityError(
        "Za preverjanje razpoložljivosti potrebuješ internetno povezavo.",
      );

      return;
    }

    if (
      selectedResourceId === null ||
      !selectedDate ||
      isLoading
    ) {
      setIsAvailabilityLoading(false);
      return;
    }

    const resourceId = selectedResourceId;

    async function fetchAvailability() {
      setIsAvailabilityLoading(true);

      try {
        const data =
          await resourceRepository.getAvailability(
            resourceId,
            selectedDate,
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
    selectedResourceId,
    selectedDate,
    availabilityAttempt,
    isLoading,
    isReadOnly,
  ]);

  // Spreminjanje izbranega vira
  function selectResource(resourceId: number) {
    if (
      isReadOnly ||
      resourceId === selectedResourceId
    ) {
      return;
    }

    setAvailability(null);
    setAvailabilityError(null);

    setSelectedResourceId(resourceId);
    setSelectedSlot(null);
  }

  // Spreminjanje izbranega datuma
  function selectDate(date: string) {
    if (
      isReadOnly ||
      date === selectedDate
    ) {
      return;
    }

    setAvailability(null);
    setAvailabilityError(null);

    setSelectedDate(date);
    setSelectedSlot(null);
  }

  // Spreminjanje izbranega termina
  function selectSlot(slot: AvailabilitySlot) {
    if (isReadOnly || !slot.available) {
      return;
    }

    setSelectedSlot(slot.start);
  }

  // Pridobivanje podatkov izbranega vira
  const selectedResource =
    resources.find(
      (resource) =>
        resource.id === selectedResourceId,
    ) ?? null;

  // Preverjanje aktualnosti razpoložljivosti
  const currentAvailability =
    !isReadOnly &&
    availability?.resource === selectedResourceId &&
    availability.date === selectedDate
      ? availability
      : null;

  // Preverjanje prvotnega termina rezervacije
  function isOriginalSlot(
    slot: AvailabilitySlot,
  ): boolean {
    return (
      reservation !== null &&
      selectedResourceId === reservation.resource &&
      Date.parse(slot.start) ===
        Date.parse(reservation.start)
    );
  }

  // Pridobivanje izbranega termina
  const selectedAvailabilitySlot =
    currentAvailability?.slots.find(
      (slot) =>
        selectedSlot !== null &&
        Date.parse(slot.start) ===
          Date.parse(selectedSlot),
    ) ?? null;

  // Preverjanje sprememb rezervacije
  const hasChanges =
    reservation !== null &&
    selectedResourceId !== null &&
    selectedSlot !== null &&
    (
      selectedResourceId !== reservation.resource ||
      Date.parse(selectedSlot) !==
        Date.parse(reservation.start)
    );

  // Preverjanje pogojev za shranjevanje
  const canSave =
    !isReadOnly &&
    reservation !== null &&
    reservation.status === "ACTIVE" &&
    Date.parse(reservation.start) > Date.now() &&
    selectedResource?.is_active === true &&
    selectedAvailabilitySlot?.available === true &&
    Date.parse(selectedAvailabilitySlot.start) > Date.now() &&
    hasChanges &&
    !isLoading &&
    !isAvailabilityLoading &&
    error === null &&
    availabilityError === null;

  return {
    reservation,
    resources,

    availability: currentAvailability,

    selectedResourceId,
    selectedResource,
    selectedDate,
    selectedSlot,
    selectedAvailabilitySlot,

    isLoading,
    isAvailabilityLoading,

    error,
    availabilityError,

    isOffline,
    isReadOnly,

    hasChanges,
    canSave,

    loadData,
    loadAvailability,

    selectResource,
    selectDate,
    selectSlot,

    isOriginalSlot,
  };
}