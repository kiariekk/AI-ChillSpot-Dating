import { useMutation, useQuery } from "convex/react";
import { Stack } from "expo-router";
import { useState } from "react";
import {
  FlatList,
  Image,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { EmptyState, LoadingScreen } from "@/components/ui";
import { BottomSheet, ConfirmContent } from "@/components/ui/BottomSheet";
import { Text } from "@/components/ui/Text";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { hapticButtonPress } from "@/lib/haptics";
import { useAppTheme } from "@/lib/theme";

export default function BlockedPeopleScreen() {
  const { colors } = useAppTheme();
  const { currentUser } = useCurrentUser();
  const blocked = useQuery(api.safety.listBlocked, currentUser ? {} : "skip");
  const unblockUser = useMutation(api.safety.unblockUser);

  const [selected, setSelected] = useState<{
    _id: Id<"users">;
    name: string;
  } | null>(null);
  const [isUnblocking, setIsUnblocking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleUnblock = async () => {
    if (!selected) return;
    setIsUnblocking(true);
    setError(null);
    try {
      await unblockUser({ userId: selected._id });
      setSelected(null);
    } catch (e) {
      console.error("Failed to unblock:", e);
      setError("That didn't work. Please try again.");
    } finally {
      setIsUnblocking(false);
    }
  };

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
      edges={["bottom"]}
    >
      <Stack.Screen
        options={{
          headerShown: true,
          title: "Blocked people",
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.onBackground,
          headerShadowVisible: false,
          headerBackButtonDisplayMode: "minimal",
        }}
      />

      {blocked === undefined ? (
        <LoadingScreen />
      ) : blocked.length === 0 ? (
        <EmptyState
          icon="ban-outline"
          title="Nobody is blocked"
          subtitle="People you block show up here, so you can unblock them later."
        />
      ) : (
        <FlatList
          data={blocked}
          keyExtractor={(person) => person._id}
          contentContainerStyle={styles.list}
          ListHeaderComponent={
            <Text style={[styles.intro, { color: colors.onSurfaceVariant }]}>
              You don&apos;t see each other on ChillSpot. If you unblock
              someone, your chat with them comes back.
            </Text>
          }
          renderItem={({ item }) => (
            <View style={styles.row}>
              <Image
                source={{
                  uri:
                    item.photo ??
                    `https://api.dicebear.com/7.x/avataaars/png?seed=${item.name}`,
                }}
                style={styles.avatar}
              />
              <View style={styles.rowText}>
                <Text
                  style={[styles.name, { color: colors.onBackground }]}
                  numberOfLines={1}
                >
                  {item.name}
                </Text>
                <Text
                  style={[styles.date, { color: colors.onSurfaceVariant }]}
                >
                  Blocked{" "}
                  {new Date(item.blockedAt).toLocaleDateString([], {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </Text>
              </View>
              <TouchableOpacity
                style={[styles.unblock, { borderColor: colors.outline }]}
                onPress={() => {
                  hapticButtonPress();
                  setError(null);
                  setSelected(item);
                }}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel={`Unblock ${item.name}`}
              >
                <Text
                  style={[styles.unblockText, { color: colors.onBackground }]}
                >
                  Unblock
                </Text>
              </TouchableOpacity>
            </View>
          )}
        />
      )}

      <BottomSheet
        visible={selected !== null}
        onClose={() => setSelected(null)}
      >
        {selected && (
          <ConfirmContent
            title={`Unblock ${selected.name}?`}
            message="You may see each other on ChillSpot again, and if you were chatting, you can both send messages. We won't tell them."
            confirmLabel={`Unblock ${selected.name}`}
            busyLabel="Unblocking..."
            isBusy={isUnblocking}
            error={error}
            onConfirm={handleUnblock}
            onCancel={() => setSelected(null)}
          />
        )}
      </BottomSheet>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  list: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 24,
  },
  intro: {
    fontSize: 16,
    lineHeight: 24,
    marginBottom: 12,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    minHeight: 76,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  rowText: {
    flex: 1,
  },
  name: {
    fontSize: 17,
    lineHeight: 23,
    fontWeight: "600",
  },
  date: {
    fontSize: 14,
    lineHeight: 20,
  },
  unblock: {
    minHeight: 44,
    paddingHorizontal: 18,
    borderWidth: 1.5,
    borderRadius: 22,
    justifyContent: "center",
  },
  unblockText: {
    fontSize: 15,
    fontWeight: "600",
  },
});
