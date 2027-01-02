import { Ionicons } from "@expo/vector-icons";
import { useMutation } from "convex/react";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, TouchableOpacity, View } from "react-native";

import {
  BottomSheet,
  ConfirmContent,
  SheetCancel,
} from "@/components/ui/BottomSheet";
import { Text } from "@/components/ui/Text";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { AdaptiveGlassView } from "@/lib/glass";
import { hapticButtonPress, hapticWarning } from "@/lib/haptics";
import { useAppTheme } from "@/lib/theme";

interface SafetyMenuProps {
  user: { _id: Id<"users">; name: string };
  /** "photo" adds a dark circle so the button shows up on top of a picture */
  variant?: "photo" | "plain";
  /** Called after blocking, for screens that should close */
  onBlocked?: () => void;
}

/**
 * The "..." button for reporting or blocking someone. Put it anywhere one person
 * can see another. When the person on screen can change, give it `key={user._id}`
 * so an open menu never switches to someone else.
 */
export function SafetyMenu({
  user,
  variant = "plain",
  onBlocked,
}: SafetyMenuProps) {
  const { colors } = useAppTheme();
  const router = useRouter();
  const blockUser = useMutation(api.safety.blockUser);

  const [step, setStep] = useState<"closed" | "menu" | "block">("closed");
  const [isBlocking, setIsBlocking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const open = () => {
    hapticButtonPress();
    setError(null);
    setStep("menu");
  };
  const close = () => setStep("closed");

  const handleReport = () => {
    hapticButtonPress();
    close();
    router.push({
      pathname: "/(app)/report/[id]",
      params: { id: user._id, name: user.name },
    });
  };

  const handleBlock = async () => {
    hapticWarning();
    setIsBlocking(true);
    setError(null);
    try {
      await blockUser({ userId: user._id });
      close();
      onBlocked?.();
    } catch (e) {
      console.error("Failed to block:", e);
      setError("That didn't work. Please try again.");
    } finally {
      setIsBlocking(false);
    }
  };

  return (
    <>
      <TouchableOpacity
        onPress={open}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityLabel={`Report or block ${user.name}`}
      >
        {variant === "photo" ? (
          <AdaptiveGlassView
            style={styles.button}
            glassEffectStyle="regular"
            fallbackColor="rgba(0,0,0,0.4)"
          >
            <Ionicons name="ellipsis-horizontal" size={22} color="#FFFFFF" />
          </AdaptiveGlassView>
        ) : (
          <View style={styles.button}>
            <Ionicons
              name="ellipsis-horizontal"
              size={24}
              color={colors.onBackground}
            />
          </View>
        )}
      </TouchableOpacity>

      <BottomSheet visible={step !== "closed"} onClose={close}>
        {step === "block" ? (
          <ConfirmContent
            title={`Block ${user.name}?`}
            message="You won't see each other in Discover, Picks or Chat, and neither of you can send messages. We won't tell them."
            confirmLabel={`Block ${user.name}`}
            busyLabel="Blocking..."
            isBusy={isBlocking}
            error={error}
            onConfirm={handleBlock}
            onCancel={close}
            note="You can unblock them later from your Profile."
          />
        ) : (
          <View>
            <MenuRow
              icon="flag-outline"
              title={`Report ${user.name}`}
              subtitle="Tell us what's wrong"
              onPress={handleReport}
            />
            <View
              style={[styles.divider, { backgroundColor: colors.outline }]}
            />
            <MenuRow
              icon="ban-outline"
              title={`Block ${user.name}`}
              subtitle="You won't see each other on ChillSpot"
              onPress={() => setStep("block")}
            />
            <SheetCancel onPress={close} />
            <Text style={[styles.note, { color: colors.onSurfaceVariant }]}>
              We never tell them.
            </Text>
          </View>
        )}
      </BottomSheet>
    </>
  );
}

interface MenuRowProps {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle: string;
  onPress: () => void;
}

function MenuRow({ icon, title, subtitle, onPress }: MenuRowProps) {
  const { colors } = useAppTheme();

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.row, { opacity: pressed ? 0.6 : 1 }]}
    >
      <View
        style={[styles.rowIcon, { backgroundColor: colors.primaryContainer }]}
      >
        <Ionicons name={icon} size={22} color={colors.primary} />
      </View>
      <View style={styles.rowText}>
        <Text style={[styles.rowTitle, { color: colors.onBackground }]}>
          {title}
        </Text>
        <Text style={[styles.rowSubtitle, { color: colors.onSurfaceVariant }]}>
          {subtitle}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    opacity: 0.5,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    minHeight: 76,
    paddingVertical: 8,
  },
  rowIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  rowTitle: {
    fontSize: 17,
    lineHeight: 23,
    fontWeight: "600",
  },
  rowSubtitle: {
    fontSize: 14,
    lineHeight: 20,
  },
  note: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
  },
});
