import {
  ActivityIndicator,
  View,
  Text,
  Pressable,
  StyleSheet,
} from "react-native";

import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import { useAuth } from "../context/AuthContext";

import LoginScreen from "../screens/LoginScreen";
import HomeScreen from "../screens/HomeScreen";
import ResourcesScreen from "../screens/ResourcesScreen";
import ResourceDetailsScreen from "../screens/ResourceDetailsScreen";
import MyReservationsScreen from "../screens/MyReservationsScreen";
import EditReservationScreen from "../screens/EditReservationScreen";

// Definicija zaslonov in njihovih parametrov
export type RootStackParamList = {
  Login: undefined;
  Home: undefined;
  Resources: undefined;
  ResourceDetails: {
    resourceId: number;
  };
  MyReservations: undefined;
  EditReservation: {
    reservationId: number;
  };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function AppNavigator() {
  const {
    isLoading,
    isAuthenticated,
    sessionError,
    restoreSession,
    logout,
  } = useAuth();

  // Prikaz nalaganja med obnovitvijo seje
  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#2563eb" />
        <Text style={styles.message}>
          Preverjanje uporabniške seje...
        </Text>
      </View>
    );
  }

  // Obravnava napake pri obnovitvi seje
  if (sessionError) {
    return (
      <View style={styles.center}>
        <Text style={styles.message}>{sessionError}</Text>

        <Pressable
          style={styles.button}
          onPress={() => void restoreSession()}
        >
          <Text style={styles.buttonText}>
            Poskusi ponovno
          </Text>
        </Pressable>

        <Pressable
          onPress={() => {
            void logout().catch(() => {
              // Ob neuspešni odjavi ostanemo na zaslonu
              // za obnovitev seje.
            });
          }}
        >
          <Text style={styles.link}>
            Nazaj na prijavo
          </Text>
        </Pressable>
      </View>
    );
  }

  // Izbira zaslonov glede na stanje prijave
  return (
  <NavigationContainer>
    <Stack.Navigator>
      {isAuthenticated ? (
        <>
          <Stack.Screen
            name="Home"
            component={HomeScreen}
            options={{ title: "DomBook" }}
          />

          <Stack.Screen
            name="Resources"
            component={ResourcesScreen}
            options={{ title: "Viri" }}
          />

          <Stack.Screen
            name="ResourceDetails"
            component={ResourceDetailsScreen}
            options={{ title: "Podrobnosti vira" }}
          />

          <Stack.Screen
            name="MyReservations"
            component={MyReservationsScreen}
            options={{ title: "Rezervacije" }}
          />

          <Stack.Screen
            name="EditReservation"
            component={EditReservationScreen}
            options={{ title: "Uredi rezervacijo" }}
          />
        </>
      ) : (
        <Stack.Screen
          name="Login"
          component={LoginScreen}
          options={{ headerShown: false }}
        />
      )}
    </Stack.Navigator>
  </NavigationContainer>
);

}

// Grafična podoba nalaganja in napak
const styles = StyleSheet.create({
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
    backgroundColor: "#ffffff",
  },
  message: {
    fontSize: 16,
    color: "#64748b",
    textAlign: "center",
    marginTop: 16,
  },
  button: {
    backgroundColor: "#2563eb",
    padding: 16,
    borderRadius: 10,
    marginTop: 24,
  },
  buttonText: {
    color: "#ffffff",
    fontWeight: "600",
  },
  link: {
    color: "#2563eb",
    marginTop: 24,
    padding: 8,
  },
});