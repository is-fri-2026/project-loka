import * as SecureStore from "expo-secure-store";

import type { TokenPair } from "../types/api";

import {
  getSessionGeneration,
  assertCurrentSession,
} from "../utils/sessionGeneration";

// Ključa za varno shranjevanje JWT žetonov
const ACCESS_TOKEN_KEY = "dombook_access_token";
const REFRESH_TOKEN_KEY = "dombook_refresh_token";

// Čakalna vrsta operacij nad žetoni
let tokenOperationQueue: Promise<void> =
  Promise.resolve();

// Zaporedno izvajanje operacij nad žetoni
function enqueueTokenOperation<T>(
  operation: () => Promise<T>,
): Promise<T> {
  const result = tokenOperationQueue.then(operation);

  // Napaka posamezne operacije ne ustavi čakalne vrste
  tokenOperationQueue = result.then(
    () => undefined,
    () => undefined,
  );

  return result;
}

// Shranjevanje obeh žetonov po uspešni prijavi
export function saveTokens(
  tokens: TokenPair,
  generation = getSessionGeneration(),
): Promise<void> {
  return enqueueTokenOperation(async () => {
    assertCurrentSession(generation);

    await SecureStore.setItemAsync(
      ACCESS_TOKEN_KEY,
      tokens.access,
    );

    assertCurrentSession(generation);

    await SecureStore.setItemAsync(
      REFRESH_TOKEN_KEY,
      tokens.refresh,
    );

    assertCurrentSession(generation);
  });
}

// Pridobivanje dostopnega žetona
export function getAccessToken(
  generation = getSessionGeneration(),
): Promise<string | null> {
  return enqueueTokenOperation(async () => {
    assertCurrentSession(generation);

    const token = await SecureStore.getItemAsync(
      ACCESS_TOKEN_KEY,
    );

    assertCurrentSession(generation);

    return token;
  });
}

// Pridobivanje osvežitvenega žetona
export function getRefreshToken(
  generation = getSessionGeneration(),
): Promise<string | null> {
  return enqueueTokenOperation(async () => {
    assertCurrentSession(generation);

    const token = await SecureStore.getItemAsync(
      REFRESH_TOKEN_KEY,
    );

    assertCurrentSession(generation);

    return token;
  });
}

// Shranjevanje novega dostopnega žetona po osvežitvi
export function saveAccessToken(
  token: string,
  generation = getSessionGeneration(),
): Promise<void> {
  return enqueueTokenOperation(async () => {
    assertCurrentSession(generation);

    await SecureStore.setItemAsync(
      ACCESS_TOKEN_KEY,
      token,
    );

    assertCurrentSession(generation);
  });
}

// Odstranitev žetonov ob odjavi
export function clearTokens(
  generation = getSessionGeneration(),
): Promise<void> {
  return enqueueTokenOperation(async () => {
    assertCurrentSession(generation);

    // Poskusimo odstraniti oba žetona tudi ob napaki
    const results = await Promise.allSettled([
      SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY),
      SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY),
    ]);

    assertCurrentSession(generation);

    for (const result of results) {
      if (result.status === "rejected") {
        throw result.reason;
      }
    }
  });
}