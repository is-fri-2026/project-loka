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

import { useEditReservation } from "../hooks/useEditReservation";
import { useUpdateReservation } from "../hooks/useUpdateReservation";

import ResourceSelector from "../components/ResourceSelector";
import DateSelector from "../components/DateSelector";
import TimeSlotSelector from "../components/TimeSlotSelector";
import OfflineBanner from "../components/OfflineBanner";

import {
  getDateFromDateTime,
  formatDate,
  formatTimeRange,
} from "../utils/dateUtils";

import { getNetworkStatus } from "../utils/networkStatus";

// Navigacijski parametri zaslona
type Props = NativeStackScreenProps<
  RootStackParamList,
  "EditReservation"
>;

export default function EditReservationScreen({
  route,
  navigation,
}: Props) {
  const { reservationId } = route.params;

  const { user, isOfflineSession } = useAuth();

  // Pridobivanje podatkov za urejanje rezervacije
  const {
    reservation,
    resources,
    availability,

    selectedResourceId,
    selectedResource,
    selectedDate,
    selectedAvailabilitySlot,

    isLoading,
    isAvailabilityLoading,

    error,
    availabilityError,

    isOffline,
    isReadOnly,

    hasChanges,
    canSave,

    loadData,
    loadAvailability,

    selectResource,
    selectDate,
    selectSlot,

    isOriginalSlot,
  } = useEditReservation(reservationId);

  // Posodabljanje rezervacije
  const {
    updateReservation,
    isSubmitting,
    error: updateError,
    clearError,
  } = useUpdateReservation();

  // Preverjanje dovoljenj za urejanje
  const canEdit =
    user?.role === "RESIDENT" &&
    reservation !== null &&
    reservation.user === user.id &&
    reservation.status === "ACTIVE" &&
    Date.parse(reservation.start) > Date.now();

  // Pridobivanje prvotnega vira rezervacije
  const originalResource =
    resources.find(
      (resource) =>
        resource.id === reservation?.resource,
    ) ?? null;

  // Potrditev in shranjevanje sprememb
  function handleSaveChanges() {
    if (
      !canEdit ||
      !canSave ||
      !reservation ||
      !selectedResource ||
      !selectedAvailabilitySlot ||
      isSubmitting ||
      isReadOnly
    ) {
      return;
    }

    clearError();

    const resourceId = selectedResource.id;
    const start = selectedAvailabilitySlot.start;

    const date = formatDate(selectedDate);

    const time = formatTimeRange(
      selectedAvailabilitySlot.start,
      selectedAvailabilitySlot.end,
    );

    Alert.alert(
      "Potrditev sprememb",
      `Ali želiš rezervacijo spremeniti na ${selectedResource.name}, ${date}, ${time}?`,
      [
        {
          text: "Nazaj",
          style: "cancel",
        },
        {
          text: "Shrani",
          onPress: async () => {
            // Ponovno preverjanje internetne povezave
            const networkStatus =
              await getNetworkStatus().catch(
                () => "unknown" as const,
              );

            if (networkStatus === "offline") {
              Alert.alert(
                "Brez internetne povezave",
                "Za urejanje rezervacije potrebuješ internet.",
              );

              return;
            }

            // Posodabljanje rezervacije prek API-ja
            const result = await updateReservation(
              reservation.id,
              {
                resource: resourceId,
                start,
              },
            );

            if (result) {
              Alert.alert(
                "Rezervacija posodobljena",
                "Spremembe rezervacije so bile uspešno shranjene.",
                [
                  {
                    text: "V redu",
                    onPress: () => navigation.goBack(),
                  },
                ],
                {
                  cancelable: false,
                },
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
          Nalaganje rezervacije...
        </Text>
      </SafeAreaView>
    );
  }

  // Napaka pri pridobivanju podatkov
  if (error || !reservation) {
    return (
      <SafeAreaView style={styles.center}>
        <Text style={styles.error}>
          {error ?? "Rezervacija ni na voljo."}
        </Text>

        <Pressable
          style={[
            styles.button,
            isReadOnly && styles.disabledButton,
          ]}
          disabled={isReadOnly}
          onPress={loadData}
        >
          <Text style={styles.buttonText}>
            Poskusi ponovno
          </Text>
        </Pressable>

        <Pressable
          style={styles.button}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.buttonText}>
            Nazaj
          </Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  // Preverjanje možnosti urejanja
  if (!canEdit) {
    return (
      <SafeAreaView style={styles.center}>
        <Text style={styles.error}>
          Te rezervacije ni mogoče urejati.
        </Text>

        <Pressable
          style={styles.button}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.buttonText}>
            Nazaj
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
        {/* Obvestilo o omejenem delovanju */}
        <OfflineBanner
          isOffline={isOffline}
          isCached={isOfflineSession}
        />

        {/* Podatki prvotne rezervacije */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>
            Trenutna rezervacija
          </Text>

          <Text style={styles.title}>
            {originalResource?.name ??
              `Vir #${reservation.resource}`}
          </Text>

          {originalResource && (
            <Text style={styles.detail}>
              Lokacija: {originalResource.location}
            </Text>
          )}

          <Text style={styles.detail}>
            {formatDate(
              getDateFromDateTime(reservation.start),
            )}
          </Text>

          <Text style={styles.selectedTime}>
            {formatTimeRange(
              reservation.start,
              reservation.end,
            )}
          </Text>
        </View>

        {/* Izbira novega vira */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>
            Izberi vir
          </Text>

          <ResourceSelector
            resources={resources}
            selectedResourceId={selectedResourceId}
            onResourceChange={(resourceId) => {
              clearError();
              selectResource(resourceId);
            }}
            disabled={isSubmitting || isReadOnly}
          />
        </View>

        {/* Izbira novega datuma */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>
            Izberi datum
          </Text>

          <DateSelector
            selectedDate={selectedDate}
            onDateChange={(date) => {
              clearError();
              selectDate(date);
            }}
            disabled={isSubmitting || isReadOnly}
          />
        </View>

        {/* Prikaz razpoložljivosti */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>
            Razpoložljivi termini
          </Text>

          {isReadOnly ? (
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
            <View>
              {availability.slots.some(
                isOriginalSlot,
              ) && (
                <Text style={styles.info}>
                  Prvotni termin je že rezerviran
                  s tvojo trenutno rezervacijo.
                  Za spremembo izberi drug prost
                  termin.
                </Text>
              )}

              <TimeSlotSelector
                slots={availability.slots}
                selectedSlot={
                  selectedAvailabilitySlot?.start ??
                  null
                }
                onSlotChange={(slot) => {
                  clearError();
                  selectSlot(slot);
                }}
                disabled={
                  isSubmitting ||
                  isReadOnly ||
                  !selectedResource?.is_active
                }
              />
            </View>
          ) : (
            <Text style={styles.info}>
              Razpoložljivost trenutno ni na voljo.
            </Text>
          )}
        </View>

        {/* Povzetek izbranih sprememb */}
        {hasChanges &&
          selectedResource &&
          selectedAvailabilitySlot &&
          !isReadOnly && (
            <View style={styles.card}>
              <Text style={styles.sectionTitle}>
                Nova rezervacija
              </Text>

              <Text style={styles.detail}>
                {selectedResource.name}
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

              {!selectedAvailabilitySlot.available && (
                <Text style={styles.error}>
                  Izbrani termin ni več na voljo.
                </Text>
              )}
            </View>
          )}

        {/* Napaka pri shranjevanju sprememb */}
        {updateError && (
          <View style={styles.card}>
            <Text style={styles.error}>
              {updateError}
            </Text>
          </View>
        )}

        {/* Shranjevanje sprememb */}
        <View style={styles.card}>
          <Pressable
            style={[
              styles.button,
              (!canSave ||
                isSubmitting ||
                isReadOnly) &&
                styles.disabledButton,
            ]}
            disabled={
              !canSave ||
              isSubmitting ||
              isReadOnly
            }
            onPress={handleSaveChanges}
          >
            {isSubmitting ? (
              <ActivityIndicator
                size="small"
                color="#ffffff"
              />
            ) : (
              <Text style={styles.buttonText}>
                Shrani spremembe
              </Text>
            )}
          </Pressable>

          {isReadOnly ? (
            <Text style={styles.info}>
              Urejanje rezervacij zahteva
              povezavo s strežnikom.
            </Text>
          ) : !hasChanges ? (
            <Text style={styles.info}>
              Izberi nov prost termin za
              shranjevanje sprememb.
            </Text>
          ) : null}
        </View>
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