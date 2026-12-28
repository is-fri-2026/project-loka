import { useState } from "react";

import {
  View,
  Text,
  Pressable,
  StyleSheet,
} from "react-native";

import type { Resource } from "../types/api";

// Vhodni parametri komponente za izbiro vira
interface ResourceSelectorProps {
  resources: Resource[];
  selectedResourceId: number | null;
  onResourceChange: (resourceId: number) => void;
  disabled?: boolean;
}

export default function ResourceSelector({
  resources,
  selectedResourceId,
  onResourceChange,
  disabled = false,
}: ResourceSelectorProps) {
  const [isExpanded, setIsExpanded] =
    useState(false);

  // Pridobivanje trenutno izbranega vira
  const selectedResource =
    resources.find(
      (resource) => resource.id === selectedResourceId,
    ) ?? null;

  // Prikaz aktivnih virov in trenutno izbranega vira
  const selectableResources = resources.filter(
    (resource) =>
      resource.is_active ||
      resource.id === selectedResourceId,
  );

  // Izbira novega vira
  function handleResourceChange(resource: Resource) {
    if (disabled || !resource.is_active) {
      return;
    }

    onResourceChange(resource.id);
    setIsExpanded(false);
  }

  return (
    <View style={styles.container}>

      {/* Trenutno izbrani vir */}
      <Pressable
        style={[
          styles.selector,
          disabled && styles.disabled,
        ]}
        onPress={() =>
          setIsExpanded((previous) => !previous)
        }
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel="Izberi vir"
        accessibilityState={{
          expanded: isExpanded,
          disabled,
        }}
      >
        <View style={styles.resourceInfo}>
          <Text style={styles.resourceName}>
            {selectedResource?.name ?? "Izberi vir"}
          </Text>

          {selectedResource && (
            <>
              <Text style={styles.resourceDetails}>
                {selectedResource.location}
                {" · "}
                Kapaciteta: {selectedResource.capacity}
              </Text>

              {!selectedResource.is_active && (
                <Text style={styles.inactiveText}>
                  Vir ni aktiven
                </Text>
              )}
            </>
          )}
        </View>

        <Text style={styles.arrow}>
          {isExpanded ? "▲" : "▼"}
        </Text>
      </Pressable>

      {/* Razširjeni seznam virov */}
      {isExpanded && !disabled && (
        <View style={styles.optionsContainer}>

          {selectableResources.length === 0 && (
            <Text style={styles.emptyText}>
              Trenutno ni na voljo aktivnih virov.
            </Text>
          )}

          {selectableResources.map((resource) => {
            const isSelected =
              resource.id === selectedResourceId;

            return (
              <Pressable
                key={resource.id}
                style={[
                  styles.option,
                  isSelected && styles.selectedOption,
                  !resource.is_active && styles.disabled,
                ]}
                onPress={() =>
                  handleResourceChange(resource)
                }
                disabled={!resource.is_active}
                accessibilityRole="button"
                accessibilityState={{
                  selected: isSelected,
                  disabled: !resource.is_active,
                }}
              >
                <View style={styles.resourceInfo}>
                  <Text
                    style={[
                      styles.resourceName,
                      isSelected &&
                        styles.selectedOptionText,
                    ]}
                  >
                    {resource.name}
                  </Text>

                  <Text style={styles.resourceDetails}>
                    {resource.location}
                    {" · "}
                    Kapaciteta: {resource.capacity}
                  </Text>

                  {!resource.is_active && (
                    <Text style={styles.inactiveText}>
                      Vir ni aktiven
                    </Text>
                  )}
                </View>

                {isSelected && (
                  <Text style={styles.checkmark}>
                    ✓
                  </Text>
                )}
              </Pressable>
            );
          })}

        </View>
      )}

    </View>
  );
}

// Grafična podoba komponente
const styles = StyleSheet.create({
  container: {
    gap: 8,
  },
  selector: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#cbd5e1",
    borderRadius: 10,
    padding: 14,
    gap: 12,
  },
  resourceInfo: {
    flex: 1,
  },
  resourceName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#172033",
  },
  resourceDetails: {
    fontSize: 13,
    color: "#64748b",
    marginTop: 4,
  },
  arrow: {
    fontSize: 12,
    color: "#64748b",
  },
  optionsContainer: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 10,
    padding: 6,
    gap: 4,
  },
  option: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 12,
    borderRadius: 8,
    gap: 12,
  },
  selectedOption: {
    backgroundColor: "#dbeafe",
  },
  selectedOptionText: {
    color: "#2563eb",
  },
  checkmark: {
    color: "#2563eb",
    fontSize: 18,
    fontWeight: "bold",
  },
  inactiveText: {
    color: "#b91c1c",
    fontSize: 12,
    marginTop: 4,
  },
  disabled: {
    opacity: 0.5,
  },
  emptyText: {
    fontSize: 14,
    color: "#64748b",
    textAlign: "center",
    padding: 12,
  },
});