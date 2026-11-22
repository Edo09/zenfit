import React, { useEffect } from "react";
import {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { DUR, EASE_OUT } from "@/src/lib/motion";
import { useColors } from "@/src/theme/colors";
import { View } from "@/src/tw";
import { AnimatedView } from "@/src/tw/animated";

export type PlateSegment = { value: number; color: string };

type PlateBarProps = {
  /** Consecutive segments, in the same unit as `total` (e.g. kcal per macro). */
  segments: PlateSegment[];
  /** What a full bar represents. If the segments exceed it the bar is full. */
  total: number;
  height?: number;
  trackColor?: string;
};

/**
 * One capsule split into plates. Each segment is a rounded bead in its data
 * color (protein / carbs / fat), separated by a thin gap like plates on a
 * bar; the unfilled remainder is the quiet track. It shows both how much of
 * the budget is spent and what it was spent on, which a plain progress bar
 * can't. Grows from the left once on mount.
 */
export function PlateBar({ segments, total, height = 14, trackColor }: PlateBarProps) {
  const colors = useColors();
  const live = segments.filter((s) => s.value > 0);
  const sum = live.reduce((a, s) => a + s.value, 0);
  const frac = total > 0 ? Math.min(1, sum / Math.max(total, 1)) : sum > 0 ? 1 : 0;

  const grow = useSharedValue(0);
  useEffect(() => {
    grow.set(withTiming(1, { duration: DUR.slow * 2, easing: EASE_OUT }));
  }, [grow]);
  const growStyle = useAnimatedStyle(() => ({ transform: [{ scaleX: grow.value }] }));

  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: Math.max(total, 1), now: Math.min(sum, total) }}
      style={{
        height,
        borderRadius: height / 2,
        overflow: "hidden",
        backgroundColor: trackColor ?? colors.surfaceElevated,
      }}
    >
      <AnimatedView
        style={[
          {
            position: "absolute",
            left: 0,
            top: 0,
            bottom: 0,
            width: `${frac * 100}%`,
            flexDirection: "row",
            gap: 3,
            transformOrigin: "left",
          },
          growStyle,
        ]}
      >
        {live.map((s, i) => (
          <View
            key={i}
            style={{ flex: s.value, backgroundColor: s.color, borderRadius: height / 2 }}
          />
        ))}
      </AnimatedView>
    </View>
  );
}
