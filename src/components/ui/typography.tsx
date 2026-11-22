import React from "react";
import type { StyleProp, TextStyle } from "react-native";

import { Text } from "@/src/tw";
import { cn } from "@/src/utils/cn";

/* Ascent type primitives. Two faces: Unbounded for titles and every numeral
   (DisplayText), Figtree for everything else. Mixed case throughout — there
   is no all-caps voice in this app. */

type DisplayWeight = "medium" | "semibold" | "bold" | "extrabold" | "black";

const WEIGHT_CLASS: Record<DisplayWeight, string> = {
  medium: "font-display-medium",
  semibold: "font-display-semibold",
  bold: "font-display",
  extrabold: "font-display-extrabold",
  black: "font-display-black",
};

/**
 * Unbounded is a wide face — at the same point size it sets roughly 30%
 * wider than the grotesque the call sites were originally sized for. Sizes
 * passed to DisplayText stay "design sizes"; this brings the rendered size
 * back so existing layouts don't overflow.
 */
const WIDTH_COMPENSATION = 0.82;

type DisplayTextProps = {
  /** Design size in px (rendered at ~82% — see WIDTH_COMPENSATION). */
  size: number;
  /** Defaults to semibold up to 21px, bold above. */
  weight?: DisplayWeight;
  /** Lock digit widths so counters don't jitter while animating. */
  tabular?: boolean;
  className?: string;
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
  adjustsFontSizeToFit?: boolean;
  children: React.ReactNode;
};

/**
 * Unbounded — screen titles, row titles, stat and hero numerals.
 * Tracking tightens as size grows (−0.01em at body sizes down to −0.035em on
 * the big numerals) because the face is generously spaced by default.
 */
export function DisplayText({
  size,
  weight,
  tabular = false,
  className,
  style,
  numberOfLines,
  adjustsFontSizeToFit,
  children,
}: DisplayTextProps) {
  const resolved: DisplayWeight = weight ?? (size >= 22 ? "bold" : "semibold");
  const px = Math.round(size * WIDTH_COMPENSATION * 10) / 10;
  const trackingEm = px >= 34 ? -0.035 : px >= 22 ? -0.025 : -0.01;
  return (
    <Text
      numberOfLines={numberOfLines}
      adjustsFontSizeToFit={adjustsFontSizeToFit}
      className={cn(WEIGHT_CLASS[resolved], "text-content-primary", className)}
      style={[
        {
          fontSize: px,
          lineHeight: Math.round(px * (px >= 34 ? 1.08 : 1.28)),
          letterSpacing: px * trackingEm,
        },
        tabular && { fontVariant: ["tabular-nums"] },
        style,
      ]}
    >
      {children}
    </Text>
  );
}

type CapsLabelProps = {
  /** Legacy size hint from the caps era; rendered a touch larger now. */
  size?: number;
  /** Ignored — kept so older call sites keep compiling. */
  em?: number;
  className?: string;
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
  children: React.ReactNode;
};

/**
 * Quiet caption. Formerly an uppercase, wide-tracked eyebrow; the name is
 * kept so its many call sites don't churn, but it now renders sentence case
 * in Figtree semibold. Use it for a short label that names a value, not as a
 * decorative heading above content.
 */
export function CapsLabel({
  size = 10,
  className,
  style,
  numberOfLines,
  children,
}: CapsLabelProps) {
  return (
    <Text
      numberOfLines={numberOfLines}
      className={cn("font-semibold text-content-tertiary", className)}
      style={[{ fontSize: Math.max(12, size + 2) }, style]}
    >
      {children}
    </Text>
  );
}
