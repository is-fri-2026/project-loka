import {
  View,
  Text,
  Pressable,
  StyleSheet,
} from "react-native";

import type { AvailabilitySlot } from "../types/api";
import { formatTimeRange } from "../utils/dateUtils";

// Vhodni parametri izbirnika terminov
interface TimeSlotSelectorProps {
  slots: AvailabilitySlot[];
  selectedSlot: string | null;
  onSlotChange: (slot: AvailabilitySlot) => void;
  disabled?: boolean;
}

export default function TimeSlotSelector({
  slots,
  selectedSlot,
  onSlotChange,
  disabled = false,
}: TimeSlotSelectorProps) {
  // Prepoznavanje terminov z enakim prikazom ure
  const labelCounts = new Map<string, number>();

  for (const slot of slots) {
    const label = formatTimeRange(slot.start, slot.end);

    labelCounts.set(
      label,
      (labelCounts.get(label) ?? 0) + 1,
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Izberi termin</Text>

      <View style={styles.legend}>
        <Text style={styles.availableText}>● Prost</Text>
        <Text style={styles.unavailableText}>
          ● Nedostopen
        </Text>
        <Text style={styles.legendSelected}>● Izbran</Text>
      </View>

      {slots.length === 0 && (
        <Text style={styles.emptyText}>
          Za izbrani datum ni terminov.
        </Text>
      )}

      <View style={styles.grid}>
        {slots.map((slot) => {
          const isSelected =
            slot.start === selectedSlot && slot.available;

          const isDisabled = disabled || !slot.available;

          const label = formatTimeRange(
            slot.start,
            slot.end,
          );

          // Razlikovanje enakih ur ob premiku ure
          const hasDuplicate =
            (labelCounts.get(label) ?? 0) > 1;

          const offset = slot.start.match(
            /([+-]\d{2}:\d{2}|Z)$/,
          )?.[0];

          const status = isSelected
            ? "Izbran"
            : slot.available
              ? "Prost"
              : "Nedostopen";

          return (
            <Pressable
              key={slot.start}
              style={[
                styles.slot,
                slot.available
                  ? styles.availableSlot
                  : styles.unavailableSlot,
                isSelected && styles.selectedSlot,
                disabled && styles.disabled,
              ]}
              onPress={() => onSlotChange(slot)}
              disabled={isDisabled}
              accessibilityRole="button"
              accessibilityLabel={
                `${label}${hasDuplicate && offset
                  ? ` UTC${offset === "Z" ? "+00:00" : offset}`
                  : ""}, ${status}`
              }
              accessibilityState={{
                selected: isSelected,
                disabled: isDisabled,
              }}
            >
              <Text
                style={[
                  styles.slotTime,
                  slot.available
                    ? styles.availableText
                    : styles.unavailableText,
                  isSelected && styles.selectedText,
                ]}
              >
                {label}
              </Text>

              {hasDuplicate && offset && (
                <Text
                  style={[
                    styles.offsetText,
                    isSelected && styles.selectedText,
                  ]}
                >
                  UTC{offset === "Z" ? "+00:00" : offset}
                </Text>
              )}

              <Text
                style={[
                  styles.slotStatus,
                  slot.available
                    ? styles.availableText
                    : styles.unavailableText,
                  isSelected && styles.selectedText,
                ]}
              >
                {status}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

// Grafična podoba izbirnika terminov
const styles = StyleSheet.create({
  container: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 12,
    padding: 12,
  },
  title: {
    fontSize: 18,
    fontWeight: "600",
    color: "#172033",
    marginBottom: 16,
  },
  legend: {
    flexDirection: "row",
    justifyContent: "center",
    flexWrap: "wrap",
    gap: 12,
    marginBottom: 16,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 8,
  },
  slot: {
    width: "32%",
    minHeight: 64,
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  availableSlot: {
    backgroundColor: "#dcfce7",
  },
  unavailableSlot: {
    backgroundColor: "#fee2e2",
  },
  selectedSlot: {
    backgroundColor: "#2563eb",
  },
  availableText: {
    color: "#15803d",
  },
  unavailableText: {
    color: "#b91c1c",
  },
  selectedText: {
    color: "#ffffff",
  },
  legendSelected: {
    color: "#2563eb",
  },
  slotTime: {
    fontSize: 12,
    fontWeight: "600",
    textAlign: "center",
  },
  slotStatus: {
    fontSize: 11,
    marginTop: 4,
  },
  offsetText: {
    fontSize: 10,
    color: "#64748b",
    marginTop: 4,
  },
  disabled: {
    opacity: 0.5,
  },
  emptyText: {
    color: "#64748b",
    textAlign: "center",
    paddingVertical: 16,
  },
});