import * as SecureStore from "expo-secure-store";

import type { User } from "../types/api";

// Ključ lokalno shranjenega uporabniškega profila
const SESSION_USER_KEY = "dombook_session_user";

// Shranjevanje uporabniškega profila
export async function saveSessionUser(
  user: User,
): Promise<void> {
  await SecureStore.setItemAsync(
    SESSION_USER_KEY,
    JSON.stringify(user),
  );
}

// Pridobivanje lokalno shranjenega profila
export async function getSessionUser():
  Promise<User | null> {
  const value = await SecureStore.getItemAsync(
    SESSION_USER_KEY,
  );

  if (value === null) {
    return null;
  }

  try {
    const user = JSON.parse(value) as User;

    // Preverjanje strukture shranjenih podatkov
    if (
      user === null ||
      typeof user !== "object" ||
      !Number.isInteger(user.id) ||
      user.id <= 0 ||
      typeof user.username !== "string" ||
      (
        user.role !== "RESIDENT" &&
        user.role !== "MANAGER"
      )
    ) {
      return null;
    }

    return user;

  } catch {
    return null;
  }
}

// Odstranjevanje lokalnega uporabniškega profila
export async function clearSessionUser():
  Promise<void> {
  await SecureStore.deleteItemAsync(
    SESSION_USER_KEY,
  );
}