import React from "react";

import { Card as GSCard } from "@/components/ui/card";
import { ChevronWatermark } from "@/src/components/ui/chevrons";
import { PressableScale } from "@/src/lib/motion";
import { useColors } from "@/src/theme/colors";
import { View } from "@/src/tw";
import { cn } from "@/src/utils/cn";

type CardProps = {
  className?: string;
  onPress?: () => void;
  children: React.ReactNode;
};

/**
 * Plain panel: surface fill, 1px hairline, 20px radius, no shadow. Use it
 * only where a boxed object is genuinely a *thing* (a routine, a plan). For
 * lists of rows prefer flush rows divided by hairlines — the app deliberately
 * avoids chopping every screen into identical cards.
 */
export function Card({ className, onPress, children }: CardProps) {
  const classes = cn("bg-surface border border-border rounded-3xl p-5", className);

  if (onPress != null) {
    // No haptic: pressable cards are navigation taps, buzzing every one is noisy
    return (
      <PressableScale onPress={onPress} className={classes} accessibilityRole="button">
        {children}
      </PressableScale>
    );
  }
  return <GSCard className={classes}>{children}</GSCard>;
}

type FeatureCardProps = {
  className?: string;
  onPress?: () => void;
  children: React.ReactNode;
  /**
   * "ink" (default) is a near-black panel; "cobalt" is Zyron Blue. Spend
   * cobalt on at most one panel per screen. Text on either uses `on-hero` /
   * `on-accent`; secondary text on ink is `on-hero-dim`, on cobalt
   * `on-field-dim`.
   */
  tone?: "ink" | "cobalt";
  /** Tone-on-tone chevron mark bleeding off the bottom-right corner. */
  mark?: boolean;
};

/** Emphatic panel for a screen's featured object (plan, membership, summary). */
export function FeatureCard({
  className,
  onPress,
  children,
  tone = "ink",
  mark = false,
}: FeatureCardProps) {
  const colors = useColors();
  const cobalt = tone === "cobalt";
  const classes = cn("rounded-3xl p-5 overflow-hidden", className);
  const style = {
    backgroundColor: cobalt ? colors.brandPrimary : colors.heroFrom,
    borderWidth: cobalt ? 0 : 1,
    borderColor: colors.heroTrack,
  };
  const body = (
    <>
      {mark && (
        <ChevronWatermark
          size={220}
          right={-48}
          bottom={-34}
          color={cobalt ? colors.fieldDeep : colors.heroTrack}
        />
      )}
      {children}
    </>
  );

  if (onPress != null) {
    return (
      <PressableScale
        onPress={onPress}
        className={classes}
        style={style}
        accessibilityRole="button"
      >
        {body}
      </PressableScale>
    );
  }
  return (
    <View className={classes} style={style}>
      {body}
    </View>
  );
}

/**
 * Fills its parent with the ink-panel color. Name kept from the gradient era;
 * it is flat now — gradient washes read as decoration, and the cobalt field /
 * ink panel carry the weight on their own.
 */
export function HeroGradient() {
  const colors = useColors();
  return (
    <View
      pointerEvents="none"
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: colors.heroFrom,
      }}
    />
  );
}
