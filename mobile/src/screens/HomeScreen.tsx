import { useState } from "react";

import {
  View,
  Text,
  StyleSheet,
  Pressable,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "../context/AuthContext";

import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../navigation/AppNavigator";

import { useNetworkStatus } from "../hooks/useNetworkStatus";
import OfflineBanner from "../components/OfflineBanner";


type Props = NativeStackScreenProps<RootStackParamList, "Home">;

export default function HomeScreen({ navigation }: Props) {
  const { user, logout, isOfflineSession } = useAuth();

  const { isOffline } = useNetworkStatus();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Obravnava odjave uporabnika
  async function handleLogout(): Promise<void> {
    setIsSubmitting(true);
    setError(null);

    try {
      await logout();
    } catch {
      setError("Odjava ni uspela. Poskusi ponovno.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        {/* Obvestilo o omejenem delovanju aplikacije */}
        <OfflineBanner
          isOffline={isOffline}
          isCached={isOfflineSession}
        />

        {(isOffline || isOfflineSession) && (
          <Text style={styles.offlineHint}>
            Še vedno lahko pregleduješ lokalno shranjene
            vire in rezervacije. Spreminjanje podatkov
            zahteva povezavo s strežnikom.
          </Text>
        )}
        <Text style={styles.title}>
          Dobrodošel, {user?.username}!
        </Text>

        <Text style={styles.subtitle}>
          Vloga: {user?.role === "MANAGER"
            ? "Upravitelj"
            : "Stanovalec"}
        </Text>

        <Text style={styles.description}>
          Uspešno si prijavljen v DomBook.
        </Text>

        {error && (
          <Text style={styles.error}>{error}</Text>
        )}


        <Pressable
            style={styles.button}
            onPress={() => navigation.navigate("Resources")}
            accessibilityRole="button"
        >
            <Text style={styles.buttonText}>
                Preglej vire
            </Text>
        </Pressable>    

        <Pressable
            style={styles.button}
            onPress={() => navigation.navigate("MyReservations")}
        >
            <Text style={styles.buttonText}>
                {user?.role === "MANAGER"
                    ? "Vse rezervacije"
                    : "Moje rezervacije"}
            </Text>
        </Pressable>

        <Pressable
          style={[
            styles.button,
            isSubmitting && { opacity: 0.6 },
          ]}
          onPress={handleLogout}
          disabled={isSubmitting}
          accessibilityRole="button"
        >
          <Text style={styles.buttonText}>
            {isSubmitting ? "Odjavljanje..." : "Odjava"}
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

// Grafična podoba začetnega zaslona
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#ffffff",
  },
  content: {
    flex: 1,
    justifyContent: "center",
    padding: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#172033",
  },
  subtitle: {
    fontSize: 16,
    color: "#64748b",
    marginTop: 8,
  },
  description: {
    fontSize: 16,
    color: "#334155",
    marginTop: 24,
  },
  button: {
    backgroundColor: "#2563eb",
    borderRadius: 10,
    padding: 16,
    alignItems: "center",
    marginTop: 32,
  },
  buttonText: {
    color: "#ffffff",
    fontWeight: "600",
    fontSize: 16,
  },
  error: {
    color: "#b91c1c",
    marginTop: 16,
  },

  offlineHint: {
    fontSize: 13,
    color: "#64748b",
    textAlign: "center",
    marginBottom: 24,
  },

});