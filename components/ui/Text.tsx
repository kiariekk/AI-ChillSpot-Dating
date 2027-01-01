import type { ComponentProps } from "react";
import {
  Text as NativeText,
  TextInput as NativeTextInput,
  StyleSheet,
  type StyleProp,
  type TextStyle,
} from "react-native";
import Animated from "react-native-reanimated";

import { fontFamilyForWeight } from "@/lib/fonts";

/** Turns `fontWeight` into the matching Open Sans font. */
function withAppFont(style: StyleProp<TextStyle>): TextStyle {
  const { fontWeight, ...rest } = StyleSheet.flatten(style) ?? {};
  return { fontFamily: fontFamilyForWeight(fontWeight), ...rest };
}

/**
 * Use these instead of the React Native versions, so all text is in Open Sans.
 * Set `fontWeight` in styles as usual.
 */
export function Text({
  style,
  ...props
}: ComponentProps<typeof NativeText>) {
  return <NativeText {...props} style={withAppFont(style)} />;
}

export function TextInput({
  style,
  ...props
}: ComponentProps<typeof NativeTextInput>) {
  return <NativeTextInput {...props} style={withAppFont(style)} />;
}

/** For text with Reanimated `entering`, `exiting` or animated styles. */
export const AnimatedText = Animated.createAnimatedComponent(Text);
