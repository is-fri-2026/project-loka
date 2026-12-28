import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";

import type {
  NativeStackScreenProps,
} from "@react-navigation/native-stack";

import type {
  RootStackParamList,
} from "../navigation/AppNavigator";

import { useAuth } from "../context/AuthContext";

import { useResourceDetails } from "../hooks/useResourceDetails";
import { useCreateReservation } from "../hooks/useCreateReservation";

import DateSelector from "../components/DateSelector";
import TimeSlotSelector from "../components/TimeSlotSelector";
import OfflineBanner from "../components/OfflineBanner";

import {
  getTodayDate,
  formatDate,
  formatTimeRange,
} from "../utils/dateUtils";

import { getNetworkStatus } from "../utils/networkStatus";

import { useState } from "react";

// Navigacijski parametri zaslona
type Props = NativeStackScreenProps<
  RootStackParamList,
  "ResourceDetails"
>;

export default function ResourceDetailsScreen({
  route,
}: Props) {
  const { resourceId } = route.params;

  const { user, isOfflineSession } = useAuth();

  // Izbrani datum in termin
  const [selectedDate, setSelectedDate] =
    useState(getTodayDate);

  const [selectedSlot, setSelectedSlot] =
    useState<string | null>(null);

  // Pridobivanje podrobnosti in razpoložljivosti vira
  const {
    resource,
    availability,
    isLoading,
    isAvailabilityLoading,
    resourceError,
    availabilityError,

    isCached,
    lastUpdated,
    isOffline,

    loadResource,
    loadAvailability,
  } = useResourceDetails(resourceId, selectedDate);

  // Ustvarjanje rezervacije
  const {
    createReservation,
    isSubmitting,
    error: reservationError,
    clearError,
  } = useCreateReservation();

  // Omejevanje rezervacij ob nedosegljivem strežniku
  const isReadOnly =
    isOffline || isOfflineSession || isCached;

  // Spreminjanje izbranega datuma
  function handleDateChange(date: string) {
    setSelectedDate(date);
    setSelectedSlot(null);
    clearError();
  }

  // Preverjanje veljavnosti izbranega termina
  const selectedAvailabilitySlot =
    availability?.slots.find(
      (slot) =>
        slot.start === selectedSlot &&
        slot.available,
    );

  // Potrditev in ustvarjanje rezervacije
  function handleCreateReservation() {
    if (
      !resource ||
      !resource.is_active ||
      !selectedAvailabilitySlot ||
      user?.role !== "RESIDENT" ||
      isSubmitting ||
      isAvailabilityLoading ||
      availabilityError ||
      isReadOnly
    ) {
      return;
    }

    const slot = selectedAvailabilitySlot;

    Alert.alert(
      "Potrditev rezervacije",
      `Ali želiš rezervirati ${resource.name} za ${formatDate(selectedDate)}, ${formatTimeRange(slot.start, slot.end)}?`,
      [
        {
          text: "Prekliči",
          style: "cancel",
        },
        {
          text: "Potrdi",
          onPress: async () => {
            // Preverjanje povezave pred pošiljanjem zahteve
            const networkStatus =
              await getNetworkStatus().catch(
                () => "unknown" as const,
              );

            if (networkStatus === "offline") {
              Alert.alert(
                "Brez internetne povezave",
                "Za ustvarjanje rezervacije potrebuješ internet.",
              );

              return;
            }

            // Ustvarjanje rezervacije prek API-ja
            const reservation = await createReservation({
              resource: resource.id,
              start: slot.start,
            });

            if (reservation) {
              setSelectedSlot(null);
              loadAvailability();

              Alert.alert(
                "Rezervacija uspešna",
                "Tvoja rezervacija je bila uspešno ustvarjena.",
                [{ text: "V redu" }],
              );
            } else {
              loadAvailability();
            }
          },
        },
      ],
    );
  }

  // Začetno nalaganje podatkov
  if (isLoading) {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator
          size="large"
          color="#2563eb"
        />

        <Text style={styles.loadingText}>
          Nalaganje podatkov vira...
        </Text>
      </SafeAreaView>
    );
  }

  // Napaka pri pridobivanju podatkov vira
  if (resourceError || !resource) {
    return (
      <SafeAreaView style={styles.center}>
        <Text style={styles.error}>
          {resourceError ??
            "Podatki vira niso na voljo."}
        </Text>

        <Pressable
          style={styles.button}
          onPress={loadResource}
        >
          <Text style={styles.buttonText}>
            Poskusi ponovno
          </Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      style={styles.container}
      edges={["bottom", "left", "right"]}
    >
      <ScrollView
        contentContainerStyle={styles.content}
      >
        {/* Obvestilo o lokalno shranjenih podatkih */}
        <OfflineBanner
          isOffline={isOffline}
          isCached={isCached || isOfflineSession}
          lastUpdated={lastUpdated}
        />

        {/* Osnovni podatki vira */}
        <View style={styles.card}>
          <Text style={styles.title}>
            {resource.name}
          </Text>

          <Text style={styles.detail}>
            Lokacija: {resource.location}
          </Text>

          <Text style={styles.detail}>
            Kapaciteta: {resource.capacity}
          </Text>

          <Text
            style={[
              styles.status,
              {
                color: resource.is_active
                  ? "#15803d"
                  : "#b91c1c",
              },
            ]}
          >
            {resource.is_active
              ? "● Aktiven"
              : "● Neaktiven"}
          </Text>
        </View>

        {/* Izbira datuma */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>
            Izberi datum
          </Text>

          <DateSelector
            selectedDate={selectedDate}
            onDateChange={handleDateChange}
            disabled={isSubmitting || isReadOnly}
          />
        </View>

        {/* Prikaz razpoložljivosti terminov */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>
            Razpoložljivi termini
          </Text>

          {isOffline || isOfflineSession ? (
            <Text style={styles.error}>
              Za preverjanje razpoložljivosti
              potrebuješ internetno povezavo.
            </Text>
          ) : isAvailabilityLoading ? (
            <View>
              <ActivityIndicator
                size="large"
                color="#2563eb"
              />

              <Text style={styles.loadingText}>
                Nalaganje terminov...
              </Text>
            </View>
          ) : availabilityError ? (
            <View>
              <Text style={styles.error}>
                {availabilityError}
              </Text>

              <Pressable
                style={styles.button}
                onPress={loadAvailability}
              >
                <Text style={styles.buttonText}>
                  Poskusi ponovno
                </Text>
              </Pressable>
            </View>
          ) : availability ? (
            <TimeSlotSelector
              slots={availability.slots}
              selectedSlot={selectedSlot}
              onSlotChange={(slot) => {
                setSelectedSlot(slot.start);
                clearError();
              }}
              disabled={
                !resource.is_active ||
                user?.role !== "RESIDENT" ||
                isSubmitting ||
                isReadOnly
              }
            />
          ) : (
            <Text style={styles.info}>
              Razpoložljivost trenutno ni na voljo.
            </Text>
          )}
        </View>

        {/* Povzetek izbranega termina */}
        {selectedAvailabilitySlot &&
          user?.role === "RESIDENT" &&
          !isAvailabilityLoading &&
          !availabilityError &&
          !isReadOnly && (
            <View style={styles.card}>
              <Text style={styles.sectionTitle}>
                Izbrani termin
              </Text>

              <Text style={styles.detail}>
                {resource.name}
              </Text>

              <Text style={styles.detail}>
                {formatDate(selectedDate)}
              </Text>

              <Text style={styles.selectedTime}>
                {formatTimeRange(
                  selectedAvailabilitySlot.start,
                  selectedAvailabilitySlot.end,
                )}
              </Text>

              <Pressable
                style={[
                  styles.button,
                  (isSubmitting || isReadOnly) &&
                    styles.disabledButton,
                ]}
                disabled={isSubmitting || isReadOnly}
                onPress={handleCreateReservation}
              >
                {isSubmitting ? (
                  <ActivityIndicator
                    size="small"
                    color="#ffffff"
                  />
                ) : (
                  <Text style={styles.buttonText}>
                    Potrdi rezervacijo
                  </Text>
                )}
              </Pressable>
            </View>
          )}

        {/* Napaka pri ustvarjanju rezervacije */}
        {reservationError && (
          <View style={styles.card}>
            <Text style={styles.error}>
              {reservationError}
            </Text>
          </View>
        )}

        {/* Obvestilo o omejitvah offline načina */}
        {isReadOnly && (
          <Text style={styles.info}>
            Ustvarjanje rezervacij je mogoče samo
            ob povezavi s strežnikom.
          </Text>
        )}

        {/* Obvestilo za upravitelja */}
        {user?.role === "MANAGER" && (
          <Text style={styles.info}>
            Kot upravitelj lahko pregleduješ
            razpoložljivost virov, rezervacij pa
            ne moreš ustvarjati.
          </Text>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

// Grafična podoba zaslona
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f8fafc",
  },
  content: {
    padding: 16,
    gap: 16,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    backgroundColor: "#f8fafc",
  },
  card: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 12,
    padding: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#172033",
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#172033",
    marginBottom: 12,
  },
  detail: {
    fontSize: 15,
    color: "#475569",
    marginBottom: 6,
  },
  status: {
    fontSize: 14,
    fontWeight: "600",
    marginTop: 8,
  },
  selectedTime: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#2563eb",
    marginTop: 8,
  },
  loadingText: {
    color: "#64748b",
    textAlign: "center",
    marginTop: 12,
  },
  error: {
    color: "#b91c1c",
    textAlign: "center",
  },
  info: {
    fontSize: 14,
    color: "#64748b",
    textAlign: "center",
    padding: 8,
  },
  button: {
    backgroundColor: "#2563eb",
    borderRadius: 10,
    padding: 14,
    alignItems: "center",
    marginTop: 16,
  },
  disabledButton: {
    opacity: 0.6,
  },
  buttonText: {
    color: "#ffffff",
    fontWeight: "600",
    fontSize: 15,
  },
});