import { useState } from "react";

import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";

import { useAuth } from "../context/AuthContext";
import { ApiError, NetworkError } from "../api/client";

export default function LoginScreen() {
  const { login } = useAuth();

  // Stanje prijavnega obrazca
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Obravnava prijave uporabnika
  async function handleLogin(): Promise<void> {
    if (isSubmitting) {
      return;
    }

    setError(null);

    // Preverjanje obveznih polj
    if (!username.trim() || !password) {
      setError("Vnesi uporabniško ime in geslo.");
      return;
    }

    setIsSubmitting(true);

    try {
      await login({
        username: username.trim(),
        password,
      });

      setPassword("");
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        setError("Napačno uporabniško ime ali geslo.");
      } else if (error instanceof NetworkError) {
        setError(error.message);
      } else {
        setError("Prijava ni uspela. Poskusi ponovno.");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.header}>
            <View style={styles.logo}>
              <Text style={styles.logoText}>D</Text>
            </View>

            <Text style={styles.title}>DomBook</Text>

            <Text style={styles.subtitle}>
              Rezervacije virov študentskega doma
            </Text>
          </View>

          <View style={styles.form}>
            <Text style={styles.formTitle}>Prijava</Text>

            <Text style={styles.label}>Uporabniško ime</Text>

            <TextInput
              style={styles.input}
              placeholder="Vnesi uporabniško ime"
              placeholderTextColor="#94a3b8"
              value={username}
              onChangeText={setUsername}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="username"
              editable={!isSubmitting}
            />

            <Text style={styles.label}>Geslo</Text>

            <TextInput
              style={styles.input}
              placeholder="Vnesi geslo"
              placeholderTextColor="#94a3b8"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoCapitalize="none"
              autoComplete="current-password"
              editable={!isSubmitting}
              returnKeyType="go"
              onSubmitEditing={handleLogin}
            />

            {error && (
              <View style={styles.errorContainer}>
                <Text
                  style={styles.errorText}
                  accessibilityLiveRegion="polite"
                >
                  {error}
                </Text>
              </View>
            )}

            <Pressable
              style={[
                styles.button,
                isSubmitting && styles.buttonDisabled,
              ]}
              onPress={handleLogin}
              disabled={isSubmitting}
              accessibilityRole="button"
            >
              {isSubmitting ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <Text style={styles.buttonText}>Prijava</Text>
              )}
            </Pressable>
          </View>

          <Text style={styles.footer}>
            DomBook · Študentski dom
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// Grafična podoba prijavnega zaslona
const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#ffffff",
  },
  container: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    justifyContent: "center",
    padding: 24,
  },
  header: {
    alignItems: "center",
    marginBottom: 40,
  },
  logo: {
    width: 64,
    height: 64,
    borderRadius: 16,
    backgroundColor: "#2563eb",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  logoText: {
    fontSize: 32,
    fontWeight: "bold",
    color: "#ffffff",
  },
  title: {
    fontSize: 32,
    fontWeight: "bold",
    color: "#172033",
  },
  subtitle: {
    fontSize: 14,
    color: "#64748b",
    textAlign: "center",
    marginTop: 8,
  },
  form: {
    width: "100%",
    maxWidth: 480,
    alignSelf: "center",
  },
  formTitle: {
    fontSize: 24,
    fontWeight: "600",
    color: "#172033",
    marginBottom: 24,
  },
  label: {
    fontSize: 14,
    fontWeight: "500",
    color: "#334155",
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: "#cbd5e1",
    borderRadius: 10,
    padding: 14,
    fontSize: 16,
    color: "#172033",
    marginBottom: 20,
  },
  button: {
    backgroundColor: "#2563eb",
    borderRadius: 10,
    minHeight: 52,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#ffffff",
  },
  errorContainer: {
    backgroundColor: "#fef2f2",
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
  },
  errorText: {
    fontSize: 14,
    color: "#b91c1c",
  },
  footer: {
    textAlign: "center",
    color: "#94a3b8",
    fontSize: 12,
    marginTop: 40,
  },
});