import { ReactNode } from "react";
import { Modal, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Text } from "@/components/ui/Text";
import { useAppTheme } from "@/lib/theme";

interface BottomSheetProps {
  visible: boolean;
  /** Called when the person taps outside the sheet or presses back */
  onClose: () => void;
  children: ReactNode;
}

/** A panel that slides over the bottom of the screen, for short choices. */
export function BottomSheet({ visible, onClose, children }: BottomSheetProps) {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.container}>
        <Pressable
          style={styles.backdrop}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Close"
        />
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: colors.background,
              paddingBottom: insets.bottom + 20,
            },
          ]}
          accessibilityViewIsModal
        >
          <View style={[styles.handle, { backgroundColor: colors.outline }]} />
          {children}
        </View>
      </View>
    </Modal>
  );
}

interface ConfirmContentProps {
  title: string;
  message: string;
  confirmLabel: string;
  busyLabel: string;
  isBusy: boolean;
  error: string | null;
  onConfirm: () => void;
  onCancel: () => void;
  /** Small print under the buttons */
  note?: string;
}

/** "Are you sure?" content for a BottomSheet. */
export function ConfirmContent({
  title,
  message,
  confirmLabel,
  busyLabel,
  isBusy,
  error,
  onConfirm,
  onCancel,
  note,
}: ConfirmContentProps) {
  const { colors } = useAppTheme();

  return (
    <View>
      <Text
        style={[styles.title, { color: colors.onBackground }]}
        accessibilityRole="header"
      >
        {title}
      </Text>
      <Text style={[styles.message, { color: colors.onSurfaceVariant }]}>
        {message}
      </Text>
      {error && (
        <Text
          style={[styles.error, { color: colors.error }]}
          accessibilityRole="alert"
        >
          {error}
        </Text>
      )}
      <Pressable
        onPress={onConfirm}
        disabled={isBusy}
        accessibilityRole="button"
        accessibilityState={{ busy: isBusy, disabled: isBusy }}
        style={({ pressed }) => [
          styles.confirm,
          {
            backgroundColor: colors.primary,
            opacity: isBusy ? 0.5 : pressed ? 0.8 : 1,
          },
        ]}
      >
        <Text style={[styles.buttonText, { color: colors.onPrimary }]}>
          {isBusy ? busyLabel : confirmLabel}
        </Text>
      </Pressable>
      <SheetCancel onPress={onCancel} />
      {note && (
        <Text style={[styles.note, { color: colors.onSurfaceVariant }]}>
          {note}
        </Text>
      )}
    </View>
  );
}

/** The plain "Cancel" button at the bottom of a sheet. */
export function SheetCancel({ onPress }: { onPress: () => void }) {
  const { colors } = useAppTheme();

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.cancel, { opacity: pressed ? 0.6 : 1 }]}
    >
      <Text style={[styles.buttonText, { color: colors.onBackground }]}>
        Cancel
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "flex-end",
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(0,0,0,0.5)",
  },
  sheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingTop: 10,
    paddingHorizontal: 20,
  },
  handle: {
    alignSelf: "center",
    width: 40,
    height: 4,
    borderRadius: 2,
    opacity: 0.3,
    marginBottom: 14,
  },
  title: {
    fontSize: 24,
    lineHeight: 32,
    fontWeight: "700",
    marginTop: 6,
    marginBottom: 8,
  },
  message: {
    fontSize: 16,
    lineHeight: 24,
    marginBottom: 20,
  },
  error: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: "600",
    marginBottom: 12,
  },
  confirm: {
    minHeight: 52,
    borderRadius: 26,
    paddingHorizontal: 24,
    paddingVertical: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  cancel: {
    minHeight: 52,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonText: {
    fontSize: 17,
    fontWeight: "600",
    textAlign: "center",
  },
  note: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
  },
});
