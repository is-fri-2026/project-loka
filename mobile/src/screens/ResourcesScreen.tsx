import {
  ActivityIndicator,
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

import { useResources } from "../hooks/useResources";
import { useNetworkStatus } from "../hooks/useNetworkStatus";

import OfflineBanner from "../components/OfflineBanner";

import type {
  Resource,
  ResourceType,
} from "../types/api";

import { useRefreshOnReconnect } from "../hooks/useRefreshOnReconnect";

// Slovenski nazivi tipov virov
const RESOURCE_TYPE_LABELS: Record<ResourceType, string> = {
  WASHING_MACHINE: "Pralni stroj",
  DRYER: "Sušilni stroj",
  GYM: "Fitnes",
  KITCHEN: "Kuhinja",
  COMMON_ROOM: "Skupni prostor",
  OTHER: "Drugo",
};

// Navigacijski parametri zaslona
type Props = NativeStackScreenProps<
  RootStackParamList,
  "Resources"
>;

export default function ResourcesScreen({
  navigation,
}: Props) {

  const {
    resources,
    isLoading,
    isRefreshing,
    error,

    isCached,
    lastUpdated,

    loadResources,
    refreshResources,
  } = useResources();

  const { isOffline } = useNetworkStatus();

  // Samodejno osveževanje virov ob ponovni povezavi
  useRefreshOnReconnect(
    refreshResources,
    !isLoading && !isRefreshing,
  );

  // Prikaz posameznega vira
  function renderResource({
    item,
  }: {
    item: Resource;
  }) {
    return (
      <Pressable
        style={({ pressed }) => [
          styles.card,
          pressed && styles.pressedCard,
        ]}
        onPress={() =>
          navigation.navigate("ResourceDetails", {
            resourceId: item.id,
          })
        }
      >
        <View style={styles.cardHeader}>
          <Text style={styles.resourceName}>
            {item.name}
          </Text>

          <Text
            style={[
              styles.status,
              {
                color: item.is_active
                  ? "#15803d"
                  : "#b91c1c",
              },
            ]}
          >
            {item.is_active
              ? "● Aktiven"
              : "● Neaktiven"}
          </Text>
        </View>

        <Text style={styles.resourceType}>
          {RESOURCE_TYPE_LABELS[item.resource_type]}
        </Text>

        <View style={styles.cardDetails}>
          <Text style={styles.detail}>
            Lokacija: {item.location}
          </Text>

          <Text style={styles.detail}>
            Kapaciteta: {item.capacity}
          </Text>
        </View>
      </Pressable>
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
          Nalaganje virov...
        </Text>
      </SafeAreaView>
    );
  }

  // Napaka brez razpoložljivih podatkov
  if (error && resources.length === 0) {
    return (
      <SafeAreaView style={styles.center}>
        <Text style={styles.error}>
          {error}
        </Text>

        <Pressable
          style={styles.button}
          onPress={() => void loadResources()}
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
        data={resources}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderResource}
        contentContainerStyle={styles.list}

        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={refreshResources}
          />
        }

        ListHeaderComponent={
          <View>
            <Text style={styles.title}>
              Viri študentskega doma
            </Text>

            <Text style={styles.subtitle}>
              Preglej vire študentskega doma.
            </Text>

            {/* Obvestilo o lokalno shranjenih podatkih */}
            <OfflineBanner
              isOffline={isOffline}
              isCached={isCached}
              lastUpdated={lastUpdated}
            />

            {/* Napaka pri osveževanju podatkov */}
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
          </View>
        }

        ListEmptyComponent={
          <Text style={styles.emptyText}>
            Trenutno ni na voljo nobenega vira.
          </Text>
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
  card: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  pressedCard: {
    opacity: 0.7,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  resourceName: {
    flex: 1,
    fontSize: 18,
    fontWeight: "600",
    color: "#172033",
  },
  status: {
    fontSize: 12,
    fontWeight: "600",
  },
  resourceType: {
    fontSize: 14,
    color: "#2563eb",
    marginTop: 8,
  },
  cardDetails: {
    marginTop: 12,
    gap: 4,
  },
  detail: {
    fontSize: 14,
    color: "#64748b",
  },
  loadingText: {
    color: "#64748b",
    marginTop: 12,
  },
  errorContainer: {
    backgroundColor: "#fee2e2",
    borderRadius: 10,
    padding: 12,
    marginBottom: 16,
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
  emptyText: {
    fontSize: 14,
    color: "#64748b",
    textAlign: "center",
    marginTop: 24,
  },
});