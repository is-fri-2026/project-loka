import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ActivityIndicator,
} from "react-native";

import type {
  ReservationWithResource,
} from "../hooks/useReservations";

import {
  formatDate,
  formatTimeRange,
  getDateFromDateTime,
} from "../utils/dateUtils";

// Vhodni parametri kartice rezervacije
interface ReservationCardProps {
  reservation: ReservationWithResource;
  showUser?: boolean;
  onCancel?: (reservationId: number) => void;
  onEdit?: (reservationId: number) => void;
  isCancelling?: boolean;
  actionsDisabled?: boolean;
}

export default function ReservationCard({
  reservation,
  showUser = false,
  onCancel,
  onEdit,
  isCancelling = false,
  actionsDisabled = false,
}: ReservationCardProps) {
  const resource = reservation.resourceDetails;

  // Določanje trenutnega stanja rezervacije
  const isCancelled =
    reservation.status === "CANCELLED";

  const now = Date.now();

  const hasEnded =
    new Date(reservation.end).getTime() <= now;

  const hasStarted =
    new Date(reservation.start).getTime() <= now;

  const statusLabel = isCancelled
    ? "Preklicana"
    : hasEnded
      ? "Zaključena"
      : hasStarted
        ? "V teku"
        : "Aktivna";

  const statusColor = isCancelled
    ? "#b91c1c"
    : hasEnded
      ? "#64748b"
      : hasStarted
        ? "#b45309"
        : "#15803d";

  // Preverjanje možnosti spreminjanja rezervacije
  const isModifiable =
    reservation.status === "ACTIVE" &&
    !hasStarted;

  const canCancel =
    isModifiable &&
    onCancel !== undefined;

  const canEdit =
    isModifiable &&
    onEdit !== undefined;

  const areActionsDisabled =
    actionsDisabled || isCancelling;

  // Pretvorba datuma in časa za prikaz
  const date = getDateFromDateTime(reservation.start);

  const formattedDate = formatDate(date);

  const formattedTime = formatTimeRange(
    reservation.start,
    reservation.end,
  );

  return (
    <View style={styles.card}>

      {/* Naziv vira in status rezervacije */}
      <View style={styles.header}>
        <Text style={styles.title}>
          {resource?.name ?? `Vir #${reservation.resource}`}
        </Text>

        <Text
          style={[
            styles.status,
            { color: statusColor },
          ]}
        >
          ● {statusLabel}
        </Text>
      </View>

      {/* Lokacija vira */}
      {resource && (
        <Text style={styles.detail}>
          Lokacija: {resource.location}
        </Text>
      )}

      {/* Podatki o stanovalcu za upravitelja */}
      {showUser && (
        <Text style={styles.detail}>
          ID stanovalca: {reservation.user}
        </Text>
      )}

      <View style={styles.divider} />

      {/* Datum in čas rezervacije */}
      <Text style={styles.date}>
        {formattedDate}
      </Text>

      <Text
        style={[
          styles.time,
          (isCancelled || hasEnded) &&
            styles.inactiveTime,
        ]}
      >
        {formattedTime}
      </Text>

      {/* Identifikator rezervacije */}
      <Text style={styles.reservationId}>
        Rezervacija #{reservation.id}
      </Text>

      {/* Dejanja nad rezervacijo */}
      {(canEdit || canCancel) && (
        <View style={styles.actions}>

          {/* Gumb za urejanje rezervacije */}
          {canEdit && (
            <Pressable
              style={[
                styles.editButton,
                areActionsDisabled &&
                  styles.disabledButton,
              ]}
              onPress={() => onEdit?.(reservation.id)}
              disabled={areActionsDisabled}
              accessibilityRole="button"
              accessibilityState={{
                disabled: areActionsDisabled,
              }}
            >
              <Text style={styles.editButtonText}>
                Uredi rezervacijo
              </Text>
            </Pressable>
          )}

          {/* Gumb za preklic rezervacije */}
          {canCancel && (
            <Pressable
              style={[
                styles.cancelButton,
                areActionsDisabled &&
                  styles.disabledButton,
              ]}
              onPress={() => onCancel?.(reservation.id)}
              disabled={areActionsDisabled}
              accessibilityRole="button"
              accessibilityState={{
                disabled: areActionsDisabled,
                busy: isCancelling,
              }}
            >
              {isCancelling ? (
                <View style={styles.loadingContainer}>
                  <ActivityIndicator
                    size="small"
                    color="#b91c1c"
                  />

                  <Text style={styles.cancelButtonText}>
                    Preklicevanje...
                  </Text>
                </View>
              ) : (
                <Text style={styles.cancelButtonText}>
                  Prekliči rezervacijo
                </Text>
              )}
            </Pressable>
          )}

        </View>
      )}

    </View>
  );
}

// Grafična podoba kartice rezervacije
const styles = StyleSheet.create({
  card: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    marginBottom: 10,
  },
  title: {
    flex: 1,
    fontSize: 18,
    fontWeight: "600",
    color: "#172033",
  },
  status: {
    fontSize: 12,
    fontWeight: "600",
  },
  detail: {
    fontSize: 14,
    color: "#64748b",
    marginBottom: 4,
  },
  divider: {
    height: 1,
    backgroundColor: "#e2e8f0",
    marginVertical: 12,
  },
  date: {
    fontSize: 14,
    color: "#475569",
  },
  time: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#2563eb",
    marginTop: 6,
  },
  inactiveTime: {
    color: "#64748b",
  },
  reservationId: {
    fontSize: 11,
    color: "#94a3b8",
    marginTop: 12,
  },
  actions: {
    borderTopWidth: 1,
    borderTopColor: "#e2e8f0",
    marginTop: 14,
    paddingTop: 14,
    gap: 8,
  },
  editButton: {
    backgroundColor: "#dbeafe",
    borderRadius: 8,
    padding: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  editButtonText: {
    color: "#2563eb",
    fontSize: 14,
    fontWeight: "600",
  },
  cancelButton: {
    backgroundColor: "#fee2e2",
    borderRadius: 8,
    padding: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  cancelButtonText: {
    color: "#b91c1c",
    fontSize: 14,
    fontWeight: "600",
  },
  disabledButton: {
    opacity: 0.5,
  },
  loadingContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
});