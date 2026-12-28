import {
  View,
  Text,
  StyleSheet,
} from "react-native";

// Vhodni parametri obvestila o stanju povezave
interface OfflineBannerProps {
  isOffline: boolean;
  isCached?: boolean;
  lastUpdated?: string | null;
}

export default function OfflineBanner({
  isOffline,
  isCached = false,
  lastUpdated = null,
}: OfflineBannerProps) {

  // Ob aktualnih podatkih in povezavi obvestilo ni potrebno
  if (!isOffline && !isCached) {
    return null;
  }

  // Oblikovanje časa zadnje sinhronizacije
  const formattedDate = lastUpdated
    ? new Intl.DateTimeFormat("sl-SI", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Europe/Ljubljana",
      }).format(new Date(lastUpdated))
    : null;

  return (
    <View
      style={styles.container}
      accessibilityRole="alert"
    >
      <Text style={styles.title}>
        {isOffline
          ? "Brez internetne povezave"
          : "Prikaz shranjenih podatkov"}
      </Text>

      <Text style={styles.description}>
        {isCached
          ? "Prikazani so lokalno shranjeni podatki, ki morda niso več aktualni."
          : "Podatkov trenutno ni mogoče osvežiti prek interneta."}
      </Text>

      {formattedDate && (
        <Text style={styles.timestamp}>
          Zadnja sinhronizacija: {formattedDate}
        </Text>
      )}
    </View>
  );
}

// Grafična podoba obvestila
const styles = StyleSheet.create({
  container: {
    backgroundColor: "#fef3c7",
    borderWidth: 1,
    borderColor: "#fde68a",
    borderRadius: 10,
    padding: 12,
    marginBottom: 16,
  },
  title: {
    fontSize: 14,
    fontWeight: "600",
    color: "#92400e",
  },
  description: {
    fontSize: 13,
    color: "#92400e",
    marginTop: 6,
  },
  timestamp: {
    fontSize: 12,
    color: "#a16207",
    marginTop: 8,
  },
});