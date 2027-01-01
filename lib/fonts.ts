import { OpenSans_400Regular } from "@expo-google-fonts/open-sans/400Regular";
import { OpenSans_500Medium } from "@expo-google-fonts/open-sans/500Medium";
import { OpenSans_600SemiBold } from "@expo-google-fonts/open-sans/600SemiBold";
import { OpenSans_700Bold } from "@expo-google-fonts/open-sans/700Bold";
import { OpenSans_800ExtraBold } from "@expo-google-fonts/open-sans/800ExtraBold";
import type { TextStyle } from "react-native";

/** Font files to load when the app starts. */
export const fontFiles = {
  OpenSans_400Regular,
  OpenSans_500Medium,
  OpenSans_600SemiBold,
  OpenSans_700Bold,
  OpenSans_800ExtraBold,
};

type FontFamily = keyof typeof fontFiles;

const FAMILY_BY_WEIGHT: Record<string, FontFamily> = {
  "500": "OpenSans_500Medium",
  "600": "OpenSans_600SemiBold",
  "700": "OpenSans_700Bold",
  bold: "OpenSans_700Bold",
  "800": "OpenSans_800ExtraBold",
  "900": "OpenSans_800ExtraBold",
};

/**
 * Each weight of Open Sans is a separate font file, so bold text needs a
 * different family instead of a `fontWeight`.
 */
export function fontFamilyForWeight(
  weight?: TextStyle["fontWeight"],
): FontFamily {
  return FAMILY_BY_WEIGHT[String(weight)] ?? "OpenSans_400Regular";
}
