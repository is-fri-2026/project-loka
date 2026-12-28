import * as reservationApi from "../api/reservationApi";

import {
  cachedRequest,
  type CachedResult,
} from "./cachedRequest";

import {
  getCache,
  saveCache,
} from "../storage/cacheStorage";

import { getSessionUser } from "../storage/sessionStorage";

import {
  getSessionGeneration,
  assertCurrentSession,
} from "../utils/sessionGeneration";

import type {
  Reservation,
  ReservationCreate,
  ReservationUpdate,
} from "../types/api";

// Posodabljanje lokalno shranjenih rezervacij
async function updateReservationCache(
  userId: number | undefined,
  reservation: Reservation,
  generation: number,
): Promise<void> {
  try {
    assertCurrentSession(generation);

    if (userId === undefined) {
      return;
    }

    // Preverjanje trenutne uporabniške seje
    const user = await getSessionUser();

    assertCurrentSession(generation);

    if (!user || user.id !== userId) {
      return;
    }

    const cachedReservations =
      await getCache<Reservation[]>(
        userId,
        "reservations",
        generation,
      );

    assertCurrentSession(generation);

    // Brez obstoječega seznama ne ustvarjamo
    // nepopolnega predpomnilnika
    if (!cachedReservations) {
      return;
    }

    const reservations = cachedReservations.data;

    const existingReservation = reservations.some(
      (item) => item.id === reservation.id,
    );

    // Posodobitev obstoječe ali dodajanje nove rezervacije
    const updatedReservations = existingReservation
      ? reservations.map((item) =>
          item.id === reservation.id
            ? reservation
            : item,
        )
      : [...reservations, reservation];

    // Ohranjanje časa zadnje celotne sinhronizacije
    await saveCache(
      userId,
      "reservations",
      updatedReservations,
      cachedReservations.updatedAt,
      generation,
    );

    assertCurrentSession(generation);

  } catch (error) {
    assertCurrentSession(generation);

    // Napaka predpomnilnika ne pomeni,
    // da sprememba na strežniku ni uspela
    console.warn(
      "Posodabljanje predpomnilnika rezervacij ni uspelo.",
      error,
    );
  }
}

// Pridobivanje uporabnika za posodobitev predpomnilnika
async function getCacheUserId(
  generation: number,
): Promise<number | undefined> {
  try {
    assertCurrentSession(generation);

    const user = await getSessionUser();

    assertCurrentSession(generation);

    return user?.id;

  } catch {
    assertCurrentSession(generation);

    return undefined;
  }
}

// Repozitorij rezervacij
export const reservationRepository = {
  // Pridobivanje vseh rezervacij prek API-ja
  async getAll(): Promise<Reservation[]> {
    return reservationApi.getReservations();
  },

  // Pridobivanje rezervacij s podporo predpomnilnika
  async getAllCached(
    userId: number,
  ): Promise<CachedResult<Reservation[]>> {
    return cachedRequest(
      userId,
      "reservations",
      () => reservationApi.getReservations(),
    );
  },

  // Pridobivanje posamezne rezervacije
  async getById(
    reservationId: number,
  ): Promise<Reservation> {
    return reservationApi.getReservation(
      reservationId,
    );
  },

  // Ustvarjanje rezervacije
  async create(
    data: ReservationCreate,
  ): Promise<Reservation> {
    const generation = getSessionGeneration();

    const userId =
      await getCacheUserId(generation);

    assertCurrentSession(generation);

    const reservation =
      await reservationApi.createReservation(data);

    assertCurrentSession(generation);

    await updateReservationCache(
      userId,
      reservation,
      generation,
    );

    assertCurrentSession(generation);

    return reservation;
  },

  // Urejanje rezervacije
  async update(
    reservationId: number,
    data: ReservationUpdate,
  ): Promise<Reservation> {
    const generation = getSessionGeneration();

    const userId =
      await getCacheUserId(generation);

    assertCurrentSession(generation);

    const reservation =
      await reservationApi.updateReservation(
        reservationId,
        data,
      );

    assertCurrentSession(generation);

    await updateReservationCache(
      userId,
      reservation,
      generation,
    );

    assertCurrentSession(generation);

    return reservation;
  },

  // Preklic rezervacije
  async cancel(
    reservationId: number,
  ): Promise<Reservation> {
    const generation = getSessionGeneration();

    const userId =
      await getCacheUserId(generation);

    assertCurrentSession(generation);

    const reservation =
      await reservationApi.cancelReservation(
        reservationId,
      );

    assertCurrentSession(generation);

    await updateReservationCache(
      userId,
      reservation,
      generation,
    );

    assertCurrentSession(generation);

    return reservation;
  },
};