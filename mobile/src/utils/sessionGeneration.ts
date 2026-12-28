// Trenutna generacija uporabniške seje
let sessionGeneration = 0;

// Pridobivanje trenutne generacije seje
export function getSessionGeneration(): number {
  return sessionGeneration;
}

// Razveljavitev prejšnje uporabniške seje
export function invalidateSession(): number {
  sessionGeneration += 1;

  return sessionGeneration;
}

// Preverjanje pripadnosti trenutni seji
export function isCurrentSession(
  generation: number,
): boolean {
  return generation === sessionGeneration;
}

// Napaka zaradi spremembe uporabniške seje
export class SessionChangedError extends Error {
  constructor() {
    super("Uporabniška seja se je spremenila.");

    this.name = "SessionChangedError";
  }
}

// Preprečevanje nadaljevanja zastarele operacije
export function assertCurrentSession(
  generation: number,
): void {
  if (!isCurrentSession(generation)) {
    throw new SessionChangedError();
  }
}