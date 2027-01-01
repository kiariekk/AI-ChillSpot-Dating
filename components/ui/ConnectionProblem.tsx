import { useAuth } from "@clerk/clerk-expo";
import { reloadAppAsync } from "expo";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Text } from "@/components/ui/Text";
import { EmptyState } from "@/components/ui/EmptyState";
import { useAppTheme } from "@/lib/theme";

/**
 * Shown when someone is signed in with Clerk but Convex couldn't confirm it.
 * Usually that means no internet when the app opened.
 */
export function ConnectionProblem() {
  const { signOut } = useAuth();
  const { colors } = useAppTheme();

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <EmptyState
        icon="cloud-offline-outline"
        title="We couldn't connect you"
        subtitle="Check your internet connection, then try again."
      >
        <View style={styles.actions}>
          <TouchableOpacity
            style={[styles.button, { backgroundColor: colors.primary }]}
            onPress={() => reloadAppAsync()}
            accessibilityRole="button"
          >
            <Text style={[styles.buttonText, { color: colors.onPrimary }]}>
              Try again
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.button}
            onPress={() => signOut()}
            accessibilityRole="button"
          >
            <Text style={[styles.buttonText, { color: colors.primary }]}>
              Sign out
            </Text>
          </TouchableOpacity>
          {__DEV__ && (
            <Text style={[styles.devNote, { color: colors.onSurfaceVariant }]}>
              Developer note: check that the Convex integration is on in Clerk,
              and that CLERK_JWT_ISSUER_DOMAIN is set in Convex.
            </Text>
          )}
        </View>
      </EmptyState>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  actions: {
    alignSelf: "stretch",
    marginTop: 24,
    gap: 8,
  },
  button: {
    minHeight: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonText: {
    fontSize: 17,
    fontWeight: "600",
  },
  devNote: {
    marginTop: 16,
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
  },
});
