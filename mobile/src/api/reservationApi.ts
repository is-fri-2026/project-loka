import { apiRequest } from "./client";
import type {
  Reservation,
  ReservationCreate,
  ReservationUpdate,
} from "../types/api";

// Pridobivanje seznama rezervacij
export function getReservations(): Promise<Reservation[]> {
  return apiRequest<Reservation[]>("/reservations/");
}

// Pridobivanje podatkov posamezne rezervacije
export function getReservation(id: number): Promise<Reservation> {
  return apiRequest<Reservation>(`/reservations/${id}/`);
}

// Ustvarjanje nove rezervacije
export function createReservation(
  data: ReservationCreate,
): Promise<Reservation> {
  return apiRequest<Reservation>("/reservations/", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

// Delno urejanje obstoječe rezervacije
export function updateReservation(
  id: number,
  data: ReservationUpdate,
): Promise<Reservation> {
  return apiRequest<Reservation>(`/reservations/${id}/`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

// Preklic obstoječe rezervacije
export function cancelReservation(id: number): Promise<Reservation> {
  return apiRequest<Reservation>(
    `/reservations/${id}/cancel/`,
    {
      method: "POST",
    },
  );
}