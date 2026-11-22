import React from "react";
import type { StyleProp, ViewStyle } from "react-native";
import Svg, { Path } from "react-native-svg";

import { View } from "@/src/tw";

/**
 * Chevron graphics, all derived from the ZYRON mark (assets/brand): two
 * nested up-chevrons in a 120 × 92 box. The chevron is this app's one
 * recurring shape — it carries information (rank, direction), it is never
 * sprinkled as decoration.
 */

const OUTER = "M60 0L120 92L60 36L0 92Z";
const INNER = "M60 50L98 92L60 71L22 92Z";
const MARK_RATIO = 92 / 120;

/**
 * The mark, oversized and tone-on-tone, bleeding off the corner of a field.
 * The parent must clip (overflow hidden); this only positions and draws.
 */
export function ChevronWatermark({
  size = 340,
  color,
  right = -84,
  bottom = -66,
  style,
}: {
  size?: number;
  color: string;
  right?: number;
  bottom?: number;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View
      pointerEvents="none"
      aria-hidden
      style={[
        { position: "absolute", right, bottom, width: size, height: size * MARK_RATIO },
        style,
      ]}
    >
      <Svg width={size} height={size * MARK_RATIO} viewBox="0 0 120 92">
        <Path d={OUTER} fill={color} />
        <Path d={INNER} fill={color} />
      </Svg>
    </View>
  );
}

// One rank band: a chevron stripe 24 wide, 4.5 thick, rising 7 at the apex.
const BAND_W = 24;
const BAND_RISE = 7;
const BAND_THICK = 4.5;
const BAND_STEP = 8.5;

const bandPath = (i: number) => {
  const y = i * BAND_STEP;
  const mid = BAND_W / 2;
  return (
    `M0 ${y + BAND_RISE}L${mid} ${y}L${BAND_W} ${y + BAND_RISE}` +
    `L${BAND_W} ${y + BAND_RISE + BAND_THICK}L${mid} ${y + BAND_THICK}` +
    `L0 ${y + BAND_RISE + BAND_THICK}Z`
  );
};

/**
 * Rank stripes — one chevron band per consecutive week of training, like
 * sergeant's stripes. Capped at 5; the number beside it carries the exact
 * count. `count` of 0 renders a single hollow-looking dim band so the slot
 * never collapses.
 */
export function ChevronStack({
  count,
  color,
  dimColor,
  width = 22,
}: {
  count: number;
  color: string;
  /** Color for the placeholder band shown at zero. */
  dimColor: string;
  /** Rendered width in px; height follows from the band count. */
  width?: number;
}) {
  const bands = Math.min(5, Math.max(1, count));
  const vbH = (bands - 1) * BAND_STEP + BAND_RISE + BAND_THICK;
  const scale = width / BAND_W;
  return (
    <Svg
      width={width}
      height={Math.round(vbH * scale)}
      viewBox={`0 0 ${BAND_W} ${vbH}`}
    >
      {Array.from({ length: bands }, (_, i) => (
        <Path key={i} d={bandPath(i)} fill={count === 0 ? dimColor : color} />
      ))}
    </Svg>
  );
}

/** A single small solid chevron, pointing up — the dock's active marker. */
export function ChevronPeak({
  width = 20,
  color,
}: {
  width?: number;
  color: string;
}) {
  return (
    <Svg width={width} height={width * 0.42} viewBox="0 0 20 8.4">
      <Path d="M0 8.4L10 0L20 8.4Z" fill={color} />
    </Svg>
  );
}
