import {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
} from "react";

import type { ReactNode } from "react";

import {
  login as apiLogin,
  getCurrentUser,
} from "../api/authApi";

import {
  ApiError,
  NetworkError,
} from "../api/client";

import {
  saveTokens,
  getRefreshToken,
  clearTokens,
} from "../storage/tokenStorage";

import {
  saveSessionUser,
  getSessionUser,
  clearSessionUser,
} from "../storage/sessionStorage";

import { clearAllCache } from "../storage/cacheStorage";

import { getNetworkStatus } from "../utils/networkStatus";
import { useNetworkStatus } from "../hooks/useNetworkStatus";

import { subscribeToSessionExpired } from "../utils/sessionEvents";
import { isTokenExpired } from "../utils/tokenUtils";

import {
  getSessionGeneration,
  invalidateSession,
  isCurrentSession,
  assertCurrentSession,
} from "../utils/sessionGeneration";

import type {
  User,
  LoginRequest,
} from "../types/api";

// Podatki in funkcije avtentikacijskega konteksta
interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  isOfflineSession: boolean;
  sessionError: string | null;

  login: (credentials: LoginRequest) => Promise<void>;
  logout: () => Promise<void>;
  restoreSession: () => Promise<void>;
}

// Ustvarjanje avtentikacijskega konteksta
const AuthContext =
  createContext<AuthContextType | undefined>(
    undefined,
  );

// Vhodni parametri ponudnika konteksta
interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({
  children,
}: AuthProviderProps) {
  const [user, setUser] =
    useState<User | null>(null);

  const [isLoading, setIsLoading] =
    useState(true);

  const [isOfflineSession, setIsOfflineSession] =
    useState(false);

  const [sessionError, setSessionError] =
    useState<string | null>(null);

  const { status } = useNetworkStatus();

  // Generacija trenutno potekajočega obnavljanja
  const restoringRef = useRef<number | null>(null);

  // Preprečevanje ponavljajočega obnavljanja seje
  const reconnectAttemptedRef = useRef(false);

  // Čakalna vrsta lokalnih operacij nad sejo
  const sessionQueueRef = useRef<Promise<void>>(
    Promise.resolve(),
  );

  // Zaporedno izvajanje lokalnih operacij
  function enqueueSessionOperation<T>(
    operation: () => Promise<T>,
  ): Promise<T> {
    const result =
      sessionQueueRef.current.then(operation);

    sessionQueueRef.current = result.then(
      () => undefined,
      () => undefined,
    );

    return result;
  }

  // Odstranjevanje lokalnih podatkov seje
  function clearLocalSession(
    generation: number,
  ): Promise<void> {
    return enqueueSessionOperation(async () => {
      assertCurrentSession(generation);

      // Poskusimo odstraniti vse lokalne podatke
      // tudi ob napaki posamezne operacije
      const results = await Promise.allSettled([
        clearTokens(generation),
        clearSessionUser(),
        clearAllCache(generation),
      ]);

      assertCurrentSession(generation);

      for (const result of results) {
        if (result.status === "rejected") {
          throw result.reason;
        }
      }
    });
  }

  // Varno shranjevanje uporabniškega profila
  function storeSessionUser(
    currentUser: User,
    generation: number,
  ): Promise<void> {
    return enqueueSessionOperation(async () => {
      assertCurrentSession(generation);

      await saveSessionUser(currentUser);

      assertCurrentSession(generation);
    });
  }

  // Zaključevanje trenutne uporabniške seje
  async function endSession(
    expectedGeneration: number,
  ): Promise<void> {
    if (!isCurrentSession(expectedGeneration)) {
      return;
    }

    // Razveljavitev vseh zahtev prejšnje seje
    const generation = invalidateSession();

    restoringRef.current = null;
    reconnectAttemptedRef.current = false;

    setUser(null);
    setIsOfflineSession(false);
    setSessionError(null);

    setIsLoading(true);

    try {
      await clearLocalSession(generation);

    } catch (error) {
      if (isCurrentSession(generation)) {
        setSessionError(
          "Čiščenje lokalne seje ni uspelo. Poskusi ponovno.",
        );

        throw error;
      }

    } finally {
      if (isCurrentSession(generation)) {
        setIsLoading(false);
      }
    }
  }

  // Obnavljanje predhodno vzpostavljene seje
  async function restoreSession(): Promise<void> {
    const generation = getSessionGeneration();

    if (restoringRef.current === generation) {
      return;
    }

    restoringRef.current = generation;

    setIsLoading(true);
    setSessionError(null);

    try {
      // Počakamo na zaključek lokalnih operacij
      await sessionQueueRef.current;

      assertCurrentSession(generation);

      const refreshToken =
        await getRefreshToken(generation);

      assertCurrentSession(generation);

      // Preverjanje obstoja in veljavnosti seje
      if (
        !refreshToken ||
        isTokenExpired(refreshToken)
      ) {
        await endSession(generation);
        return;
      }

      const networkStatus =
        await getNetworkStatus().catch(
          () => "unknown" as const,
        );

      assertCurrentSession(generation);

      // Obnavljanje seje brez internetne povezave
      if (networkStatus === "offline") {
        throw new NetworkError(
          "Internetna povezava ni na voljo.",
        );
      }

      // Preverjanje seje prek produkcijskega API-ja
      const currentUser =
        await getCurrentUser();

      assertCurrentSession(generation);

      await storeSessionUser(
        currentUser,
        generation,
      );

      assertCurrentSession(generation);


      setUser(currentUser);
      setIsOfflineSession(false);

    } catch (error) {
      // Zastarela operacija ne sme spreminjati seje
      if (!isCurrentSession(generation)) {
        return;
      }

      // Lokalni profil uporabimo samo ob omrežni napaki
      if (error instanceof NetworkError) {
        try {
          const refreshToken =
            await getRefreshToken(generation);

          const storedUser =
            await getSessionUser();

          assertCurrentSession(generation);

          if (
            refreshToken &&
            !isTokenExpired(refreshToken) &&
            storedUser
          ) {
            setUser(storedUser);
            setIsOfflineSession(true);

            return;
          }

          if (
            !refreshToken ||
            isTokenExpired(refreshToken)
          ) {
            await endSession(generation);
            return;
          }

        } catch {
          // Lokalnega profila ni mogoče obnoviti
        }

        if (!isCurrentSession(generation)) {
          return;
        }

        setUser(null);
        setIsOfflineSession(false);

        setSessionError(
          "Internetna povezava ni na voljo in lokalne seje ni mogoče obnoviti.",
        );

      } else if (
        error instanceof ApiError &&
        error.status === 401
      ) {
        // Neveljavne seje ne obnovimo iz predpomnilnika
        await endSession(generation).catch(() => undefined);

      } else {
        setUser(null);
        setIsOfflineSession(false);

        setSessionError(
          "Obnovitev seje ni uspela. Poskusi ponovno.",
        );
      }

    } finally {
      // Stara operacija ne sme zaključiti nove
      if (restoringRef.current === generation) {
        restoringRef.current = null;
      }

      if (isCurrentSession(generation)) {
        setIsLoading(false);
      }
    }
  }

  // Obravnava potekle uporabniške seje
  useEffect(() => {
    const unsubscribe = subscribeToSessionExpired(() => {
      const generation = getSessionGeneration();

      void endSession(generation).catch((error) => {
        console.warn(
          "Brisanje potekle uporabniške seje ni uspelo.",
          error,
        );
      });
    });

    return unsubscribe;
  }, []);

  // Obnavljanje seje ob zagonu aplikacije
  useEffect(() => {
    void restoreSession();
  }, []);

  // Obnavljanje seje ob ponovni vzpostavitvi povezave
  useEffect(() => {
    if (status === "offline") {
      reconnectAttemptedRef.current = false;
      return;
    }

    if (!isOfflineSession) {
      reconnectAttemptedRef.current = false;
      return;
    }

    // Največ en samodejni poskus na ponovno povezavo
    if (
      status === "online" &&
      !isLoading &&
      !reconnectAttemptedRef.current
    ) {
      reconnectAttemptedRef.current = true;

      void restoreSession();
    }
  }, [status, isOfflineSession, isLoading]);

  // Periodično preverjanje veljavnosti offline seje
  useEffect(() => {
    if (!isOfflineSession && status !== "offline") {
      return;
    }

    if (!user) {
      return;
    }

    const generation = getSessionGeneration();

    let cancelled = false;

    async function checkOfflineSession() {
      try {
        const refreshToken =
          await getRefreshToken(generation);

        if (
          cancelled ||
          !isCurrentSession(generation)
        ) {
          return;
        }

        if (
          !refreshToken ||
          isTokenExpired(refreshToken)
        ) {
          await endSession(generation);
        }

      } catch (error) {
        if (
          !cancelled &&
          isCurrentSession(generation)
        ) {
          console.warn(
            "Preverjanje offline seje ni uspelo.",
            error,
          );
        }
      }
    }

    void checkOfflineSession();

    const interval = setInterval(() => {
      void checkOfflineSession();
    }, 30000);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [isOfflineSession, status, user]);

  // Prijava uporabnika
  async function login(
    credentials: LoginRequest,
  ): Promise<void> {
    // Nova prijava razveljavi prejšnjo sejo
    const generation = invalidateSession();

    restoringRef.current = null;
    reconnectAttemptedRef.current = false;

    setUser(null);
    setIsOfflineSession(false);
    setSessionError(null);

    try {
      // Čiščenje podatkov pred začetkom nove prijave
      await clearLocalSession(generation);

      assertCurrentSession(generation);

      const tokens = await apiLogin(credentials);

      assertCurrentSession(generation);

      // Shranjevanje novih žetonov
      await saveTokens(tokens, generation);

      assertCurrentSession(generation);

      // Pridobivanje uporabniškega profila
      const currentUser =
        await getCurrentUser();

      assertCurrentSession(generation);

      await storeSessionUser(
        currentUser,
        generation,
      );

      assertCurrentSession(generation);

      setUser(currentUser);
      setIsOfflineSession(false);

    } catch (error) {
      // Neuspešna stara prijava ne sme izbrisati nove
      if (isCurrentSession(generation)) {
        setUser(null);
        setIsOfflineSession(false);

        try {
          await clearLocalSession(generation);

        } catch (cleanupError) {
          if (isCurrentSession(generation)) {
            setSessionError(
              "Čiščenje lokalne seje ni uspelo. Poskusi ponovno.",
            );
          }

          console.warn(
            "Čiščenje neuspešne prijave ni uspelo.",
            cleanupError,
          );
        }
      }

      throw error;
    }
  }

  // Odjava uporabnika in čiščenje lokalnih podatkov
  async function logout(): Promise<void> {
    await endSession(getSessionGeneration());
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: user !== null,
        isOfflineSession,
        sessionError,
        login,
        logout,
        restoreSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// Dostop do avtentikacijskega konteksta
export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);

  if (context === undefined) {
    throw new Error(
      "useAuth mora biti uporabljen znotraj AuthProvider.",
    );
  }

  return context;
}