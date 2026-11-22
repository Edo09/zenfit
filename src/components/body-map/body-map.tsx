import React, { useRef } from "react";
import { useTranslation } from "react-i18next";
import Svg, { Path } from "react-native-svg";

import { useColors } from "@/src/theme/colors";
import { useThemeScheme } from "@/src/theme/theme-store";
import { Pressable, Text, View } from "@/src/tw";

import { regionAt } from "./hit-test";
import {
  BODY_FIGURES,
  BODY_REGIONS,
  BODY_VIEWBOX,
  type BodyRegion,
  type BodyView,
} from "./shapes";

export { BODY_REGIONS, type BodyRegion } from "./shapes";

/**
 * Heat ramp for trained regions, weakest to strongest. Dark: from a dim
 * cobalt up to a light, bright blue. Light: from a pale tint down to a deep
 * cobalt, so "more" always reads as "more ink" on either canvas.
 */
const RAMP = {
  dark: ["#17306E", "#1A56F0", "#7BA3FF"],
  light: ["#C3D3FF", "#1A56F0", "#0A36B8"],
} as const;

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rampColor(stops: readonly string[], t: number): string {
  const x = Math.min(1, Math.max(0, t)) * (stops.length - 1);
  const i = Math.min(stops.length - 2, Math.floor(x));
  const f = x - i;
  const a = hexToRgb(stops[i]);
  const b = hexToRgb(stops[i + 1]);
  const mix = (k: number) => Math.round(a[k] + (b[k] - a[k]) * f);
  return `rgb(${mix(0)},${mix(1)},${mix(2)})`;
}

/** The map's heat color for a 0..1 level, for legends that must match it. */
export function useHeatColor(): (level: number) => string {
  const scheme = useThemeScheme();
  return (level) => rampColor(RAMP[scheme], level);
}

type BodyMapProps = {
  /** 0..1 training strength per region. A missing or 0 region is neutral. */
  intensity?: Partial<Record<BodyRegion, number>>;
  /** Regions drawn as picked (solid cobalt) — the AI focus selector. */
  selected?: readonly BodyRegion[];
  /** Regions drawn in the warning color: trained too little. */
  weak?: readonly BodyRegion[];
  /** One region outlined (the one whose numbers are on screen). */
  highlight?: BodyRegion | null;
  /** Makes the regions tappable. Omit for a display-only map. */
  onPressRegion?: (region: BodyRegion) => void;
  /** Height of each figure in px; width follows the artwork's proportions. */
  height?: number;
  /** Which figures to draw. */
  view?: "both" | BodyView;
  /** "Front" / "Rear" labels under the figures. */
  captions?: boolean;
  accessibilityLabel?: string;
};

/**
 * The muscle map: front and back figures drawn from the traced artwork
 * (shapes.ts), colored from the theme. Six tappable regions that are the same
 * six groups used everywhere else in the app (chest, back, shoulders, arms,
 * core, legs), so a tap here means exactly what the AI generator and the
 * Progress numbers already understand.
 *
 * Colors: neutral for untouched muscles, the cobalt heat ramp for trained
 * ones, solid cobalt for picked ones, amber for under-trained ones. Picked and
 * weak are also told apart by the caller's text, never by color alone.
 *
 * Taps: the SVG itself takes no touches. One press target sits over each
 * figure and hit-test.ts finds the region from the traced outlines (a tap
 * near a muscle counts), which behaves the same on native and web.
 */
export function BodyMap({
  intensity,
  selected,
  weak,
  highlight,
  onPressRegion,
  height = 220,
  view = "both",
  captions = true,
  accessibilityLabel,
}: BodyMapProps) {
  const colors = useColors();
  const scheme = useThemeScheme();
  const { t } = useTranslation();
  const stops = RAMP[scheme];
  const interactive = onPressRegion != null;
  // Where the finger went down, in the figure's own pixels. A Pressable's
  // onPress comes from a click on web and carries no position, but onPressIn
  // does on both platforms, so the position is taken at press-in and used when
  // the press completes (a drag that starts on the map never selects).
  const downAt = useRef<{ x: number; y: number } | null>(null);

  const fillFor = (region: BodyRegion): string => {
    if (selected?.includes(region)) return colors.brandPrimary;
    if (weak?.includes(region)) return colors.warning;
    const level = intensity?.[region] ?? 0;
    return level > 0 ? rampColor(stops, level) : colors.borderStrong;
  };

  const width = Math.round((height * BODY_VIEWBOX.width) / BODY_VIEWBOX.height);
  const views: BodyView[] = view === "both" ? ["front", "back"] : [view];

  return (
    <View
      className="flex-row items-start justify-center"
      style={{ gap: Math.round(width * 0.18) }}
      accessibilityRole={accessibilityLabel != null ? "image" : undefined}
      accessibilityLabel={accessibilityLabel}
    >
      {views.map((v) => (
        <View key={v} className="items-center gap-1.5">
          <Pressable
            disabled={!interactive}
            onPressIn={(e) => {
              downAt.current = { x: e.nativeEvent.locationX, y: e.nativeEvent.locationY };
            }}
            onPress={() => {
              const at = downAt.current;
              if (at == null) return;
              const region = regionAt(
                v,
                (at.x * BODY_VIEWBOX.width) / width,
                (at.y * BODY_VIEWBOX.height) / height,
              );
              if (region != null) onPressRegion?.(region);
            }}
            // The chips next to the map are the accessible way to make the same
            // choice; the figure is a shortcut for people who can see it.
            accessible={false}
            importantForAccessibility="no-hide-descendants"
          >
            <Svg
              width={width}
              height={height}
              viewBox={`0 0 ${BODY_VIEWBOX.width} ${BODY_VIEWBOX.height}`}
              pointerEvents="none"
            >
              <Path d={BODY_FIGURES[v].silhouette} fill={colors.surfaceElevated} fillRule="evenodd" />
              {BODY_REGIONS.map((region) => {
                const outlined = highlight === region;
                return (
                  <Path
                    key={region}
                    d={BODY_FIGURES[v].regions[region]}
                    fill={fillFor(region)}
                    fillRule="evenodd"
                    stroke={outlined ? colors.contentPrimary : undefined}
                    strokeWidth={outlined ? 1.4 : undefined}
                    strokeLinejoin="round"
                  />
                );
              })}
            </Svg>
          </Pressable>
          {captions && (
            <Text className="text-xs font-semibold text-content-tertiary">
              {t(v === "front" ? "bodyMap.front" : "bodyMap.rear")}
            </Text>
          )}
        </View>
      ))}
    </View>
  );
}
