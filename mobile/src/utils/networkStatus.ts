import NetInfo from "@react-native-community/netinfo";

import type {
  NetInfoState,
} from "@react-native-community/netinfo";

// Možna stanja internetne povezave
export type NetworkStatus =
  | "online"
  | "offline"
  | "unknown";

// Pretvorba podatkov knjižnice NetInfo v stanje povezave
function resolveNetworkStatus(
  state: NetInfoState,
): NetworkStatus {
  if (
    state.isConnected === false ||
    state.isInternetReachable === false
  ) {
    return "offline";
  }

  if (
    state.isConnected === true &&
    state.isInternetReachable === true
  ) {
    return "online";
  }

  return "unknown";
}

// Enkratno preverjanje trenutnega stanja povezave
export async function getNetworkStatus():
  Promise<NetworkStatus> {
  const state = await NetInfo.fetch();

  return resolveNetworkStatus(state);
}

// Spremljanje sprememb internetne povezave
export function subscribeToNetworkStatus(
  listener: (status: NetworkStatus) => void,
): () => void {
  return NetInfo.addEventListener((state) => {
    listener(resolveNetworkStatus(state));
  });
}