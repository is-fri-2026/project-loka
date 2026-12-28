import { apiRequest } from "./client";
import type {
  Resource,
  Availability,
} from "../types/api";

// Pridobivanje seznama vseh virov
export function getResources(): Promise<Resource[]> {
  return apiRequest<Resource[]>("/resources/");
}

// Pridobivanje podatkov posameznega vira
export function getResource(id: number): Promise<Resource> {
  return apiRequest<Resource>(`/resources/${id}/`);
}

// Pridobivanje razpoložljivih terminov na izbrani datum
export function getAvailability(
  resourceId: number,
  date: string,
): Promise<Availability> {
  return apiRequest<Availability>(
    `/resources/${resourceId}/availability/?date=${encodeURIComponent(date)}`,
  );
}