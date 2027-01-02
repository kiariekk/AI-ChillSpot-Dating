import { useAuth } from "@clerk/clerk-expo";
import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import {
  Linking,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { GlassButton } from "@/components/glass";
import { Text } from "@/components/ui/Text";
import { Doc, Id } from "@/convex/_generated/dataModel";
import { SUPPORT_EMAIL } from "@/lib/constants";
import { useAppTheme } from "@/lib/theme";

type Reason = Doc<"reports">["reason"];

// We promise never to tell people they were reported, so these stay general and
// don't mention a report. "in_person" could give away who it was, so it gets the
// same wording as "other".
const REASON_TEXT: Record<Reason, string> = {
  fake: "Using photos or details that aren't yours. That goes against our house rules.",
  scam: "Asking people for money. That goes against our house rules.",
  threatening:
    "Being rude or threatening. That goes against our house rules.",
  sexual:
    "Sending sexual content people didn't ask for. That goes against our house rules.",
  underage:
    "You must be 18 or older to use ChillSpot, and we couldn't confirm that you are.",
  in_person: "Something that goes against our house rules.",
  other: "Something that goes against our house rules.",
};

interface SuspendedScreenProps {
  userId: Id<"users">;
  reason: Reason;
}

/** Replaces the whole app while someone's account is suspended. */
export function SuspendedScreen({ userId, reason }: SuspendedScreenProps) {
  const { signOut } = useAuth();
  const { colors } = useAppTheme();
  const [couldNotOpenEmail, setCouldNotOpenEmail] = useState(false);

  const handleContact = async () => {
    const subject = encodeURIComponent("Please look at my account again");
    const body = encodeURIComponent(`\n\nAccount: ${userId}`);
    try {
      await Linking.openURL(
        `mailto:${SUPPORT_EMAIL}?subject=${subject}&body=${body}`,
      );
    } catch {
      setCouldNotOpenEmail(true); // No email app on this phone
    }
  };

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View
          style={[styles.icon, { backgroundColor: colors.primaryContainer }]}
        >
          <Ionicons name="lock-closed-outline" size={40} color={colors.primary} />
        </View>
        <Text
          style={[styles.title, { color: colors.onBackground }]}
          accessibilityRole="header"
        >
          Your account is suspended
        </Text>
        <Text style={[styles.subtitle, { color: colors.onSurfaceVariant }]}>
          You can&apos;t use ChillSpot for now, and other people can&apos;t see
          you.
        </Text>

        <View style={[styles.card, { borderColor: colors.outline }]}>
          <Fact
            icon="shield-checkmark-outline"
            title="Why"
            text={REASON_TEXT[reason]}
          />
          <Divider />
          <Fact
            icon="chatbubble-outline"
            title="Your chats are kept"
            text="If we lift the suspension, everything comes back as it was."
          />
          {SUPPORT_EMAIL && (
            <>
              <Divider />
              <Fact
                icon="chatbubbles-outline"
                title="Think we got it wrong?"
                text="Write to us and a person will look at it again."
              />
            </>
          )}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        {SUPPORT_EMAIL && (
          <GlassButton label="Ask us to look again" onPress={handleContact} />
        )}
        <TouchableOpacity
          style={styles.signOut}
          onPress={() => signOut()}
          accessibilityRole="button"
        >
          <Text style={[styles.signOutText, { color: colors.onBackground }]}>
            Sign out
          </Text>
        </TouchableOpacity>
        {SUPPORT_EMAIL ? (
          <Text
            style={[styles.note, { color: colors.onSurfaceVariant }]}
            selectable
          >
            {couldNotOpenEmail
              ? `We couldn't open your email app. Please write to ${SUPPORT_EMAIL}`
              : `You can also write to ${SUPPORT_EMAIL}`}
          </Text>
        ) : (
          __DEV__ && (
            <Text style={[styles.note, { color: colors.onSurfaceVariant }]}>
              Developer note: set EXPO_PUBLIC_SUPPORT_EMAIL so people can ask you
              to look again.
            </Text>
          )
        )}
      </View>
    </SafeAreaView>
  );
}

interface FactProps {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  text: string;
}

function Fact({ icon, title, text }: FactProps) {
  const { colors } = useAppTheme();

  return (
    <View style={styles.fact}>
      <Ionicons name={icon} size={22} color={colors.primary} />
      <View style={styles.factText}>
        <Text style={[styles.factTitle, { color: colors.onBackground }]}>
          {title}
        </Text>
        <Text style={[styles.factBody, { color: colors.onSurfaceVariant }]}>
          {text}
        </Text>
      </View>
    </View>
  );
}

function Divider() {
  const { colors } = useAppTheme();
  return <View style={[styles.divider, { backgroundColor: colors.outline }]} />;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
    paddingVertical: 24,
  },
  icon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 24,
  },
  title: {
    fontSize: 24,
    lineHeight: 32,
    fontWeight: "700",
    textAlign: "center",
    marginBottom: 8,
  },
  subtitle: {
    maxWidth: 300,
    fontSize: 16,
    lineHeight: 24,
    textAlign: "center",
    marginBottom: 24,
  },
  card: {
    alignSelf: "stretch",
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 20,
    paddingHorizontal: 18,
    paddingVertical: 4,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    opacity: 0.5,
  },
  fact: {
    flexDirection: "row",
    gap: 14,
    paddingVertical: 14,
  },
  factText: {
    flex: 1,
    gap: 2,
  },
  factTitle: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: "600",
  },
  factBody: {
    fontSize: 15,
    lineHeight: 22,
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 16,
  },
  signOut: {
    minHeight: 52,
    alignItems: "center",
    justifyContent: "center",
  },
  signOutText: {
    fontSize: 17,
    fontWeight: "600",
  },
  note: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
  },
});
