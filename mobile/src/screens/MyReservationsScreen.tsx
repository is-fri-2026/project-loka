import {
  useState,
  useMemo,
  useEffect,
} from "react";

import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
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

import { useReservations } from "../hooks/useReservations";
import { useCancelReservation } from "../hooks/useCancelReservation";
import { useNetworkStatus } from "../hooks/useNetworkStatus";

import ReservationCard from "../components/ReservationCard";
import OfflineBanner from "../components/OfflineBanner";

import {
  getDateFromDateTime,
  formatDate,
  formatTimeRange,
} from "../utils/dateUtils";

import { getNetworkStatus } from "../utils/networkStatus";

import { useRefreshOnReconnect } from "../hooks/useRefreshOnReconnect";

// Možnosti filtriranja rezervacij
type ReservationFilter = "upcoming" | "history";

// Navigacijski parametri zaslona
type Props = NativeStackScreenProps<
  RootStackParamList,
  "MyReservations"
>;

export default function MyReservationsScreen({
  navigation,
}: Props) {
  const { user, isOfflineSession } = useAuth();

  const { isOffline } = useNetworkStatus();

  const {
    reservations,
    isLoading,
    isRefreshing,
    error,

    isCached,
    lastUpdated,

    loadReservations,
    refreshReservations,
  } = useReservations();

  const {
    cancelReservation,
    cancellingId,
    isCancelling,
    error: cancellationError,
    clearError,
  } = useCancelReservation();

  const [filter, setFilter] =
    useState<ReservationFilter>("upcoming");

  const [now, setNow] =
    useState(Date.now());

  const isManager = user?.role === "MANAGER";

  // Samodejno osveževanje rezervacij ob ponovni povezavi
  useRefreshOnReconnect(
    refreshReservations,
    !isLoading && !isRefreshing && !isCancelling,
  );

  // Spreminjanje rezervacij zahteva aktualne podatke
  const isReadOnly =
    isOffline ||
    isOfflineSession ||
    isCached ||
    error !== null;

  // Samodejno posodabljanje trenutnega časa
  useEffect(() => {
    const interval = setInterval(() => {
      setNow(Date.now());
    }, 30000);

    return () => {
      clearInterval(interval);
    };
  }, []);

  // Prihodnje aktivne rezervacije
  const upcomingReservations = useMemo(() => {
    return reservations
      .filter(
        (reservation) =>
          reservation.status === "ACTIVE" &&
          Date.parse(reservation.start) > now,
      )
      .sort(
        (a, b) =>
          Date.parse(a.start) -
          Date.parse(b.start),
      );
  }, [reservations, now]);

  // Pretekle in preklicane rezervacije
  const historyReservations = useMemo(() => {
    return reservations
      .filter(
        (reservation) =>
          reservation.status === "CANCELLED" ||
          Date.parse(reservation.start) <= now,
      )
      .sort(
        (a, b) =>
          Date.parse(b.start) -
          Date.parse(a.start),
      );
  }, [reservations, now]);

  const displayedReservations =
    filter === "upcoming"
      ? upcomingReservations
      : historyReservations;

  // Odpiranje zaslona za urejanje rezervacije
  function handleEditReservation(
    reservationId: number,
  ) {
    if (
      isReadOnly ||
      isCancelling ||
      isRefreshing ||
      user?.role !== "RESIDENT"
    ) {
      return;
    }

    const reservation = reservations.find(
      (item) => item.id === reservationId,
    );

    if (
      !reservation ||
      reservation.user !== user.id ||
      reservation.status !== "ACTIVE" ||
      Date.parse(reservation.start) <= Date.now()
    ) {
      return;
    }

    clearError();

    navigation.navigate("EditReservation", {
      reservationId,
    });
  }

  // Potrditev in preklic rezervacije
  function handleCancelReservation(
    reservationId: number,
  ) {
    if (
      isReadOnly ||
      isCancelling ||
      isRefreshing ||
      !user
    ) {
      return;
    }

    const reservation = reservations.find(
      (item) => item.id === reservationId,
    );

    if (
      !reservation ||
      reservation.status !== "ACTIVE" ||
      Date.parse(reservation.start) <= Date.now() ||
      (!isManager && reservation.user !== user.id)
    ) {
      return;
    }

    clearError();

    const resourceName =
      reservation.resourceDetails?.name ??
      `Vir #${reservation.resource}`;

    const date = formatDate(
      getDateFromDateTime(reservation.start),
    );

    const time = formatTimeRange(
      reservation.start,
      reservation.end,
    );

    Alert.alert(
      "Preklic rezervacije",
      `Ali želiš preklicati rezervacijo za ${resourceName}, ${date}, ${time}?`,
      [
        {
          text: "Nazaj",
          style: "cancel",
        },
        {
          text: "Prekliči rezervacijo",
          style: "destructive",
          onPress: async () => {
            // Ponovno preverjanje internetne povezave
            const networkStatus =
              await getNetworkStatus().catch(
                () => "unknown" as const,
              );

            if (networkStatus === "offline") {
              Alert.alert(
                "Brez internetne povezave",
                "Za preklic rezervacije potrebuješ internet.",
              );

              return;
            }

            // Preklic rezervacije prek API-ja
            const result = await cancelReservation(
              reservationId,
            );

            await refreshReservations();

            if (result) {
              Alert.alert(
                "Rezervacija preklicana",
                "Rezervacija je bila uspešno preklicana.",
                [{ text: "V redu" }],
              );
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
          Nalaganje rezervacij...
        </Text>
      </SafeAreaView>
    );
  }

  // Napaka brez razpoložljivih podatkov
  if (error && reservations.length === 0) {
    return (
      <SafeAreaView style={styles.center}>
        <Text style={styles.error}>
          {error}
        </Text>

        <Pressable
          style={styles.button}
          onPress={() => void loadReservations()}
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
      <FlatList
        data={displayedReservations}
        keyExtractor={(item) => String(item.id)}

        extraData={{
          now,
          cancellingId,
          isCancelling,
          isRefreshing,
          isReadOnly,
        }}

        contentContainerStyle={styles.list}

        renderItem={({ item }) => (
          <ReservationCard
            reservation={item}
            showUser={isManager}

            onEdit={
              user?.role === "RESIDENT" &&
              item.user === user.id
                ? handleEditReservation
                : undefined
            }

            onCancel={
              user &&
              (isManager || item.user === user.id)
                ? handleCancelReservation
                : undefined
            }

            isCancelling={
              cancellingId === item.id
            }

            actionsDisabled={
              isCancelling ||
              isRefreshing ||
              isReadOnly
            }
          />
        )}

        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => {
              if (!isCancelling) {
                void refreshReservations();
              }
            }}
          />
        }

        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={styles.title}>
              {isManager
                ? "Vse rezervacije"
                : "Moje rezervacije"}
            </Text>

            <Text style={styles.subtitle}>
              {isManager
                ? "Preglej rezervacije študentskega doma."
                : "Preglej svoje prihodnje in pretekle rezervacije."}
            </Text>

            {/* Obvestilo o lokalno shranjenih podatkih */}
            <OfflineBanner
              isOffline={isOffline}
              isCached={isCached || isOfflineSession}
              lastUpdated={lastUpdated}
            />

            {/* Omejitve spreminjanja rezervacij */}
            {isReadOnly && (
              <Text style={styles.offlineHint}>
                Za urejanje in preklic rezervacij
                potrebuješ povezavo s strežnikom
                in aktualne podatke.
              </Text>
            )}

            {/* Filtriranje rezervacij */}
            <View style={styles.filterContainer}>
              <Pressable
                style={[
                  styles.filterButton,
                  filter === "upcoming" &&
                    styles.activeFilter,
                ]}
                disabled={isCancelling}
                onPress={() => setFilter("upcoming")}
              >
                <Text
                  style={[
                    styles.filterText,
                    filter === "upcoming" &&
                      styles.activeFilterText,
                  ]}
                >
                  Prihodnje ({upcomingReservations.length})
                </Text>
              </Pressable>

              <Pressable
                style={[
                  styles.filterButton,
                  filter === "history" &&
                    styles.activeFilter,
                ]}
                disabled={isCancelling}
                onPress={() => setFilter("history")}
              >
                <Text
                  style={[
                    styles.filterText,
                    filter === "history" &&
                      styles.activeFilterText,
                  ]}
                >
                  Zgodovina ({historyReservations.length})
                </Text>
              </Pressable>
            </View>

            {/* Napaka pri pridobivanju rezervacij */}
            {error && (
              <View style={styles.errorContainer}>
                <Text style={styles.error}>
                  {error}
                </Text>

                <Text style={styles.errorHint}>
                  Prikazani so predhodno pridobljeni podatki.
                </Text>
              </View>
            )}

            {/* Napaka pri preklicu rezervacije */}
            {cancellationError && (
              <View style={styles.errorContainer}>
                <Text style={styles.error}>
                  {cancellationError}
                </Text>

                <Pressable
                  style={styles.dismissButton}
                  onPress={clearError}
                >
                  <Text style={styles.dismissButtonText}>
                    Zapri obvestilo
                  </Text>
                </Pressable>
              </View>
            )}
          </View>
        }

        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyTitle}>
              {filter === "upcoming"
                ? "Ni prihodnjih rezervacij"
                : "Ni preteklih rezervacij"}
            </Text>

            <Text style={styles.emptyText}>
              {filter === "upcoming"
                ? "Trenutno ni aktivnih prihodnjih rezervacij."
                : "Pretekle in preklicane rezervacije bodo prikazane tukaj."}
            </Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

// Grafična podoba zaslona
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f8fafc",
  },
  list: {
    flexGrow: 1,
    padding: 16,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    backgroundColor: "#f8fafc",
  },
  header: {
    marginBottom: 16,
  },
  title: {
    fontSize: 26,
    fontWeight: "bold",
    color: "#172033",
  },
  subtitle: {
    fontSize: 14,
    color: "#64748b",
    marginTop: 6,
    marginBottom: 20,
  },
  filterContainer: {
    flexDirection: "row",
    backgroundColor: "#e2e8f0",
    borderRadius: 10,
    padding: 4,
    gap: 4,
  },
  filterButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 4,
    alignItems: "center",
    borderRadius: 8,
  },
  activeFilter: {
    backgroundColor: "#ffffff",
  },
  filterText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#64748b",
  },
  activeFilterText: {
    color: "#2563eb",
  },
  loadingText: {
    color: "#64748b",
    marginTop: 12,
  },
  offlineHint: {
    fontSize: 13,
    color: "#64748b",
    textAlign: "center",
    marginBottom: 16,
  },
  errorContainer: {
    backgroundColor: "#fee2e2",
    borderRadius: 10,
    padding: 12,
    marginTop: 12,
  },
  error: {
    color: "#b91c1c",
    textAlign: "center",
  },
  errorHint: {
    fontSize: 12,
    color: "#b91c1c",
    textAlign: "center",
    marginTop: 6,
  },
  dismissButton: {
    alignItems: "center",
    marginTop: 10,
    padding: 6,
  },
  dismissButtonText: {
    color: "#b91c1c",
    fontSize: 13,
    fontWeight: "600",
  },
  button: {
    backgroundColor: "#2563eb",
    borderRadius: 10,
    padding: 14,
    alignItems: "center",
    marginTop: 16,
  },
  buttonText: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "600",
  },
  emptyContainer: {
    alignItems: "center",
    paddingVertical: 40,
    paddingHorizontal: 16,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#334155",
    textAlign: "center",
  },
  emptyText: {
    fontSize: 14,
    color: "#64748b",
    textAlign: "center",
    marginTop: 8,
  },
});