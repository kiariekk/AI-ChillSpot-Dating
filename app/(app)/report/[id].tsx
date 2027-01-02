import { Ionicons } from "@expo/vector-icons";
import { useMutation } from "convex/react";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import {
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { GlassButton } from "@/components/glass";
import { EmptyState, KeyboardAwareView } from "@/components/ui";
import { Text, TextInput } from "@/components/ui/Text";
import { api } from "@/convex/_generated/api";
import { Doc, Id } from "@/convex/_generated/dataModel";
import { hapticSelection, hapticSuccess } from "@/lib/haptics";
import { useAppTheme } from "@/lib/theme";

type Reason = Doc<"reports">["reason"];

// TypeScript complains here if the server gets a reason without a label
const REASON_LABELS: Record<Reason, string> = {
  fake: "Fake profile or photos",
  scam: "Scam or asking for money",
  threatening: "Rude or threatening",
  sexual: "Unwanted sexual content",
  underage: "Might be under 18",
  in_person: "Something that happened in person",
  other: "Something else",
};
const REASONS = Object.keys(REASON_LABELS) as Reason[];
const EMERGENCY_NUMBER = "112";

export default function ReportScreen() {
  const { colors } = useAppTheme();
  const router = useRouter();
  const { id, name = "this person" } = useLocalSearchParams<{
    id: string;
    name: string;
  }>();
  const reportUser = useMutation(api.safety.reportUser);

  const [reason, setReason] = useState<Reason | null>(null);
  const [details, setDetails] = useState("");
  const [alsoBlock, setAlsoBlock] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [isSent, setIsSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const needsDetails = reason === "other";
  const canSend =
    reason !== null && (!needsDetails || details.trim().length > 0);

  const handleSend = async () => {
    if (!reason || !canSend || isSending) return;
    setIsSending(true);
    setError(null);
    try {
      await reportUser({
        userId: id as Id<"users">,
        reason,
        details: details.trim() || undefined,
        alsoBlock,
      });
      hapticSuccess();
      setIsSent(true);
    } catch (e) {
      console.error("Failed to send report:", e);
      setError("Your report wasn't sent. Please try again.");
    } finally {
      setIsSending(false);
    }
  };

  const handleDone = () => {
    // After a block, the chat or profile underneath is gone, so skip past it
    if (alsoBlock && router.canDismiss()) router.dismissAll();
    else router.back();
  };

  const header = (
    <Stack.Screen
      options={{
        headerShown: true,
        title: isSent ? "" : `Report ${name}`,
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.onBackground,
        headerShadowVisible: false,
        headerBackButtonDisplayMode: "minimal",
        headerBackVisible: !isSent,
      }}
    />
  );

  if (isSent) {
    return (
      <SafeAreaView
        style={[styles.container, { backgroundColor: colors.background }]}
        edges={["bottom"]}
      >
        {header}
        <EmptyState
          icon="checkmark"
          title="Thanks for telling us"
          subtitle={`We'll review your report. We won't tell ${name}.`}
        >
          {alsoBlock && (
            <View style={[styles.blockedNote, { borderColor: colors.outline }]}>
              <Ionicons name="ban-outline" size={22} color={colors.primary} />
              <Text
                style={[styles.blockedText, { color: colors.onBackground }]}
              >
                {name} is blocked. You won&apos;t see each other any more.
              </Text>
            </View>
          )}
        </EmptyState>
        <View style={styles.footer}>
          <GlassButton label="Done" onPress={handleDone} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
      edges={["bottom"]}
    >
      {header}
      <KeyboardAwareView keyboardVerticalOffset={90}>
        <ScrollView
          style={styles.container}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Text style={[styles.intro, { color: colors.onSurfaceVariant }]}>
            What&apos;s wrong? Pick the closest one. We won&apos;t tell {name}.
            To look into it, we may read your chat with them.
          </Text>

          <View
            style={[styles.reasons, { borderColor: colors.outline }]}
            accessibilityRole="radiogroup"
          >
            {REASONS.map((key, index) => {
              const isSelected = reason === key;
              return (
                <Pressable
                  key={key}
                  onPress={() => {
                    hapticSelection();
                    setReason(key);
                  }}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: isSelected }}
                  style={[
                    styles.reason,
                    index > 0 && {
                      borderTopWidth: StyleSheet.hairlineWidth,
                      borderTopColor: colors.outline,
                    },
                    isSelected && { backgroundColor: colors.primaryContainer },
                  ]}
                >
                  <Ionicons
                    name={isSelected ? "radio-button-on" : "radio-button-off"}
                    size={24}
                    color={isSelected ? colors.primary : colors.outline}
                  />
                  <Text
                    style={[
                      styles.reasonText,
                      {
                        color: isSelected
                          ? colors.onPrimaryContainer
                          : colors.onBackground,
                        fontWeight: isSelected ? "600" : "400",
                      },
                    ]}
                  >
                    {REASON_LABELS[key]}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.field}>
            <Text style={[styles.label, { color: colors.onBackground }]}>
              {needsDetails
                ? "Tell us what happened"
                : "Anything else we should know? (optional)"}
            </Text>
            <TextInput
              style={[
                styles.input,
                { color: colors.onBackground, borderColor: colors.outline },
              ]}
              value={details}
              onChangeText={setDetails}
              placeholder="What happened, and when?"
              placeholderTextColor={colors.onSurfaceVariant}
              accessibilityLabel="Details"
              multiline
              maxLength={1000}
              textAlignVertical="top"
            />
          </View>

          <View style={styles.blockRow}>
            <View style={styles.blockText}>
              <Text style={[styles.blockTitle, { color: colors.onBackground }]}>
                Block {name} too
              </Text>
              <Text
                style={[styles.blockHint, { color: colors.onSurfaceVariant }]}
              >
                You won&apos;t see each other any more
              </Text>
            </View>
            <Switch
              value={alsoBlock}
              onValueChange={setAlsoBlock}
              trackColor={{ true: colors.primary, false: colors.outline }}
              thumbColor="#FFFFFF"
              accessibilityLabel={`Block ${name} too`}
            />
          </View>
        </ScrollView>

        <View style={styles.footer}>
          {error && (
            <Text
              style={[styles.error, { color: colors.error }]}
              accessibilityRole="alert"
            >
              {error}
            </Text>
          )}
          <GlassButton
            label={isSending ? "Sending..." : "Send report"}
            onPress={handleSend}
            disabled={!canSend || isSending}
          />
          <Pressable
            onPress={() => Linking.openURL(`tel:${EMERGENCY_NUMBER}`)}
            accessibilityRole="link"
            style={styles.emergency}
          >
            <Ionicons name="call-outline" size={18} color={colors.primary} />
            <Text style={[styles.emergencyText, { color: colors.primary }]}>
              In danger now? Call {EMERGENCY_NUMBER}
            </Text>
          </Pressable>
        </View>
      </KeyboardAwareView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 16,
    gap: 20,
  },
  intro: {
    fontSize: 16,
    lineHeight: 24,
  },
  reasons: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 20,
    overflow: "hidden",
  },
  reason: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    minHeight: 50,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  reasonText: {
    flex: 1,
    fontSize: 16,
    lineHeight: 22,
  },
  field: {
    gap: 8,
  },
  label: {
    fontSize: 15,
    fontWeight: "600",
  },
  input: {
    minHeight: 92,
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    lineHeight: 22,
  },
  blockRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  blockText: {
    flex: 1,
  },
  blockTitle: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: "600",
  },
  blockHint: {
    fontSize: 14,
    lineHeight: 20,
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 8,
  },
  error: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: "600",
    textAlign: "center",
    marginBottom: 10,
  },
  emergency: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    minHeight: 48,
  },
  emergencyText: {
    fontSize: 15,
    fontWeight: "600",
  },
  blockedNote: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    marginTop: 24,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 20,
  },
  blockedText: {
    flexShrink: 1,
    fontSize: 16,
    lineHeight: 23,
  },
});
