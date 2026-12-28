import { jwtDecode } from "jwt-decode";

// Pridobivanje časa poteka JWT žetona
export function getTokenExpiration(
  token: string,
): number | null {
  try {
    const payload = jwtDecode(token);

    if (
      typeof payload.exp !== "number" ||
      !Number.isFinite(payload.exp)
    ) {
      return null;
    }

    // Pretvorba sekund v milisekunde
    return payload.exp * 1000;

  } catch {
    return null;
  }
}

// Preverjanje časovne veljavnosti JWT žetona
export function isTokenExpired(
  token: string,
): boolean {
  const expiration = getTokenExpiration(token);

  return (
    expiration === null ||
    expiration <= Date.now()
  );
}