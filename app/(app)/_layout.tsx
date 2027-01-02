import { useAuth } from "@clerk/clerk-expo";
import { useConvexAuth } from "convex/react";
import { Stack } from "expo-router";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import { SuspendedScreen } from "@/components/safety";
import { ConnectionProblem } from "@/components/ui";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { fontFamilyForWeight } from "@/lib/fonts";
import { useAppTheme } from "@/lib/theme";

export default function AppLayout() {
  const { isSignedIn } = useAuth();
  const { isAuthenticated, isLoading: isAuthLoading } = useConvexAuth();
  const { currentUser: profile } = useCurrentUser();
  const { colors } = useAppTheme();

  // Signed in with Clerk, but Convex couldn't confirm it
  if (isSignedIn && !isAuthLoading && !isAuthenticated) {
    return <ConnectionProblem />;
  }

  // Still loading - show a spinner
  if (profile === undefined) {
    return (
      <View style={[styles.loading, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  // Nothing else may load for a suspended account: the server refuses it all
  if (profile?.suspension) {
    return (
      <SuspendedScreen userId={profile._id} reason={profile.suspension.reason} />
    );
  }

  const hasProfile = profile !== null;

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        headerTitleStyle: { fontFamily: fontFamilyForWeight("600") },
      }}
    >
      {/* Onboarding - only when NO profile exists */}
      <Stack.Protected guard={!hasProfile}>
        <Stack.Screen name="onboarding" />
      </Stack.Protected>

      {/* Main app - only when profile EXISTS */}
      <Stack.Protected guard={hasProfile}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="edit-profile" options={{ headerShown: true, title: "Edit Profile" }} />
        <Stack.Screen name="chat/[id]" options={{ headerShown: true, title: "Chat" }} />
        <Stack.Screen name="profile/[id]" options={{ presentation: "modal" }} />
        <Stack.Screen name="report/[id]" options={{ headerShown: true, title: "Report" }} />
        <Stack.Screen name="blocked" options={{ headerShown: true, title: "Blocked people" }} />
      </Stack.Protected>
    </Stack>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
});
