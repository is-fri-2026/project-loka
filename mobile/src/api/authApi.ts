import { apiRequest } from "./client";
import type {
  LoginRequest,
  TokenPair,
  User,
} from "../types/api";

// Prijava uporabnika in pridobivanje JWT žetonov
export function login(credentials: LoginRequest): Promise<TokenPair> {
  return apiRequest<TokenPair>("/token/", {
    method: "POST",
    authenticated: false,
    body: JSON.stringify(credentials),
  });
}

// Pridobivanje podatkov prijavljenega uporabnika
export function getCurrentUser(): Promise<User> {
  return apiRequest<User>("/me/");
}