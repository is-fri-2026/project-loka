import { useState } from "react";

import {
  View,
  Text,
  Pressable,
  StyleSheet,
} from "react-native";

import {
  getTodayDate,
  addDays,
  formatDate,
} from "../utils/dateUtils";

// Vhodni parametri datumskega izbirnika
interface DateSelectorProps {
  selectedDate: string;
  onDateChange: (date: string) => void;
  disabled?: boolean;
}

export default function DateSelector({
  selectedDate,
  onDateChange,
  disabled = false,
}: DateSelectorProps) {
  const today = getTodayDate();

  // Začetek prikazanega sedemdnevnega obdobja
  const [weekStart, setWeekStart] = useState(
    () => selectedDate >= today ? selectedDate : today,
  );

  // Priprava sedmih zaporednih datumov
  const dates = Array.from(
    { length: 7 },
    (_, index) => addDays(weekStart, index),
  );

  // Premik na prejšnje obdobje
  function previousWeek() {
    const previous = addDays(weekStart, -7);

    setWeekStart(previous < today ? today : previous);
  }

  // Premik na naslednje obdobje
  function nextWeek() {
    setWeekStart(addDays(weekStart, 7));
  }

  // Oblikovanje naziva meseca in leta
  const monthFormatter = new Intl.DateTimeFormat("sl-SI", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

  const firstMonth = monthFormatter.format(
    new Date(`${dates[0]}T00:00:00Z`),
  );

  const lastMonth = monthFormatter.format(
    new Date(`${dates[6]}T00:00:00Z`),
  );

  const monthLabel =
    firstMonth === lastMonth
      ? firstMonth
      : `${firstMonth} – ${lastMonth}`;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Izberi datum</Text>

      <View style={styles.header}>
        <Pressable
          style={[
            styles.arrowButton,
            (disabled || weekStart <= today) &&
              styles.disabled,
          ]}
          onPress={previousWeek}
          disabled={disabled || weekStart <= today}
          accessibilityRole="button"
          accessibilityLabel="Prejšnjih sedem dni"
        >
          <Text style={styles.arrowText}>‹</Text>
        </Pressable>

        <Text style={styles.month}>{monthLabel}</Text>

        <Pressable
          style={[
            styles.arrowButton,
            disabled && styles.disabled,
          ]}
          onPress={nextWeek}
          disabled={disabled}
          accessibilityRole="button"
          accessibilityLabel="Naslednjih sedem dni"
        >
          <Text style={styles.arrowText}>›</Text>
        </Pressable>
      </View>

      <View style={styles.days}>
        {dates.map((date) => {
          const dateObject = new Date(`${date}T00:00:00Z`);

          const isSelected = date === selectedDate;
          const isDisabled = disabled || date < today;

          const weekday = new Intl.DateTimeFormat("sl-SI", {
            weekday: "short",
            timeZone: "UTC",
          }).format(dateObject);

          return (
            <Pressable
              key={date}
              style={[
                styles.day,
                isSelected && styles.selectedDay,
                isDisabled && styles.disabled,
              ]}
              onPress={() => onDateChange(date)}
              disabled={isDisabled}
              accessibilityRole="button"
              accessibilityLabel={formatDate(date)}
              accessibilityState={{
                selected: isSelected,
                disabled: isDisabled,
              }}
            >
              <Text
                style={[
                  styles.weekday,
                  isSelected && styles.selectedText,
                ]}
              >
                {weekday}
              </Text>

              <Text
                style={[
                  styles.dayNumber,
                  isSelected && styles.selectedText,
                ]}
              >
                {dateObject.getUTCDate()}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={styles.selectedDate}>
        {formatDate(selectedDate)}
      </Text>
    </View>
  );
}

// Grafična podoba datumskega izbirnika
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
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    marginBottom: 16,
  },
  month: {
    flex: 1,
    textAlign: "center",
    fontSize: 14,
    fontWeight: "600",
    color: "#334155",
  },
  arrowButton: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: "#f1f5f9",
    alignItems: "center",
    justifyContent: "center",
  },
  arrowText: {
    fontSize: 26,
    color: "#2563eb",
  },
  days: {
    flexDirection: "row",
    gap: 4,
  },
  day: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#f1f5f9",
    borderRadius: 8,
    paddingVertical: 12,
  },
  selectedDay: {
    backgroundColor: "#2563eb",
  },
  weekday: {
    fontSize: 11,
    color: "#64748b",
    marginBottom: 6,
  },
  dayNumber: {
    fontSize: 18,
    fontWeight: "600",
    color: "#172033",
  },
  selectedText: {
    color: "#ffffff",
  },
  disabled: {
    opacity: 0.4,
  },
  selectedDate: {
    fontSize: 13,
    color: "#64748b",
    textAlign: "center",
    marginTop: 16,
  },
});