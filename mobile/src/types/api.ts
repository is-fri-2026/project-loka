// Vloge uporabnikov
export type UserRole = "RESIDENT" | "MANAGER";

// Podatki prijavljenega uporabnika
export interface User {
  id: number;
  username: string;
  role: UserRole;
}

// Podatki za prijavo
export interface LoginRequest {
  username: string;
  password: string;
}

// Par JWT žetonov
export interface TokenPair {
  access: string;
  refresh: string;
}

// Odgovor pri osveževanju dostopnega žetona
export interface AccessToken {
  access: string;
}

// Vrste virov
export type ResourceType =
  | "WASHING_MACHINE"
  | "DRYER"
  | "GYM"
  | "KITCHEN"
  | "COMMON_ROOM"
  | "OTHER";

// Podatki posameznega vira
export interface Resource {
  id: number;
  name: string;
  resource_type: ResourceType;
  location: string;
  capacity: number;
  is_active: boolean;
}

// Status rezervacije
export type ReservationStatus = "ACTIVE" | "CANCELLED";

// Podatki rezervacije
export interface Reservation {
  id: number;
  user: number;
  resource: number;
  start: string;
  end: string;
  status: ReservationStatus;
}

// Podatki za ustvarjanje rezervacije
export interface ReservationCreate {
  resource: number;
  start: string;
}

// Podatki za delno urejanje rezervacije
export interface ReservationUpdate {
  resource?: number;
  start?: string;
}

// Posamezen termin
export interface AvailabilitySlot {
  start: string;
  end: string;
  available: boolean;
}

// Razpoložljivost vira na izbrani datum
export interface Availability {
  resource: number;
  date: string;
  slots: AvailabilitySlot[];
}