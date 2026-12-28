type SessionExpiredListener = () => void;

const listeners = new Set<SessionExpiredListener>();

// Naročanje na obvestila o poteku uporabniške seje
export function subscribeToSessionExpired(
  listener: SessionExpiredListener,
): () => void {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

// Obveščanje o poteku uporabniške seje
export function notifySessionExpired(): void {
  listeners.forEach((listener) => {
    listener();
  });
}