import { API_BASE_URL, API_TIMEOUT_MS } from "../config/api";

import {
  getAccessToken,
  getRefreshToken,
  saveAccessToken,
  clearTokens,
} from "../storage/tokenStorage";

import type { AccessToken } from "../types/api";

import { notifySessionExpired } from "../utils/sessionEvents";

import {
  getSessionGeneration,
  assertCurrentSession,
} from "../utils/sessionGeneration";

// Napaka, ki jo vrne REST API
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public data?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

// Napaka pri komunikaciji s strežnikom
export class NetworkError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "NetworkError";
  }
}

// Dodatne nastavitve API zahteve
interface ApiRequestOptions extends RequestInit {
  authenticated?: boolean;
}

// Pošiljanje HTTP zahteve s časovno omejitvijo
async function request(
  endpoint: string,
  options: RequestInit,
): Promise<Response> {
  const controller = new AbortController();

  const timeout = setTimeout(
    () => controller.abort(),
    API_TIMEOUT_MS,
  );

  try {
    return await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      signal: controller.signal,
    });

  } catch {
    if (controller.signal.aborted) {
      throw new NetworkError(
        "Strežnik se ni odzval pravočasno.",
      );
    }

    throw new NetworkError(
      "Povezava s strežnikom ni mogoča.",
    );

  } finally {
    clearTimeout(timeout);
  }
}

// Obravnava potekle uporabniške seje
async function expireSession(
  generation: number,
): Promise<never> {
  assertCurrentSession(generation);

  await clearTokens();

  assertCurrentSession(generation);

  notifySessionExpired();

  throw new ApiError(401, "Seja je potekla.");
}

// Pridobivanje novega dostopnega žetona
async function refreshAccessToken(
  generation: number,
): Promise<string> {
  assertCurrentSession(generation);


  const refresh = await getRefreshToken();

  assertCurrentSession(generation);

  if (!refresh) {
    return expireSession(generation);
  }

  const response = await request("/token/refresh/", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ refresh }),
  });

  // Preverjanje seje po odgovoru strežnika
  assertCurrentSession(generation);

  if (
    response.status === 401 ||
    response.status === 400
  ) {
    return expireSession(generation);
  }

  if (!response.ok) {
    throw new ApiError(
      response.status,
      "Osveževanje seje ni uspelo.",
    );
  }

  const data: AccessToken = await response.json();

  assertCurrentSession(generation);

  // Preverjanje prejetega dostopnega žetona
  if (
    typeof data?.access !== "string" ||
    !data.access
  ) {
    throw new ApiError(
      502,
      "Strežnik je vrnil neveljaven dostopni žeton.",
    );
  }

  await saveAccessToken(data.access);

  assertCurrentSession(generation);


  return data.access;
}

// Podatki o trenutno potekajočem osveževanju
interface RefreshOperation {
  generation: number;
  promise: Promise<string>;
}

let refreshOperation: RefreshOperation | null = null;

// Preprečevanje več sočasnih osvežitev iste seje
function refreshTokenOnce(
  generation: number,
): Promise<string> {
  assertCurrentSession(generation);

  if (refreshOperation?.generation === generation) {
    return refreshOperation.promise;
  }

  const promise = refreshAccessToken(generation)
    .finally(() => {
      // Stara operacija ne sme odstraniti nove
      if (refreshOperation?.promise === promise) {
        refreshOperation = null;
      }
    });

  refreshOperation = {
    generation,
    promise,
  };

  return promise;
}

// Osrednja funkcija za komunikacijo z REST API-jem
export async function apiRequest<T>(
  endpoint: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  // Zahtevo povežemo s trenutno uporabniško sejo
  const generation = getSessionGeneration();

  const {
    authenticated = true,
    ...requestOptions
  } = options;

  const headers = new Headers(requestOptions.headers);

  headers.set("Accept", "application/json");

  if (requestOptions.body) {
    headers.set("Content-Type", "application/json");
  }

  let accessToken: string | null = null;

  // Dodajanje dostopnega žetona zaščitenim zahtevam
  if (authenticated) {
    accessToken = await getAccessToken();

    assertCurrentSession(generation);

    if (!accessToken) {
      accessToken = await refreshTokenOnce(generation);
    }

    headers.set(
      "Authorization",
      `Bearer ${accessToken}`,
    );
  }

  assertCurrentSession(generation);

  let response = await request(endpoint, {
    ...requestOptions,
    headers,
  });

  assertCurrentSession(generation);

  // Ob neveljavnem žetonu zahtevo ponovimo največ enkrat
  if (response.status === 401 && authenticated) {
    const currentToken = await getAccessToken();

    assertCurrentSession(generation);

    const newToken =
      currentToken && currentToken !== accessToken
        ? currentToken
        : await refreshTokenOnce(generation);

    assertCurrentSession(generation);

    headers.set(
      "Authorization",
      `Bearer ${newToken}`,
    );

    response = await request(endpoint, {
      ...requestOptions,
      headers,
    });

    assertCurrentSession(generation);

    if (response.status === 401) {
      return expireSession(generation);
    }
  }

  // Obravnava HTTP napak
  if (!response.ok) {
    const data = await response.json().catch(() => null);

    assertCurrentSession(generation);

    const message =
      typeof data?.detail === "string"
        ? data.detail
        : `Zahteva ni uspela (HTTP ${response.status}).`;

    throw new ApiError(
      response.status,
      message,
      data,
    );
  }

  // Obravnava uspešnega odgovora brez vsebine
  if (response.status === 204) {
    return undefined as T;
  }

  const data = await response.json() as T;

  // Zavrnitev odgovora prejšnje uporabniške seje
  assertCurrentSession(generation);

  return data;
}