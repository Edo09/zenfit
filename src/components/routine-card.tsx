import React from "react";
import { useTranslation } from "react-i18next";

import { DisplayText } from "@/src/components/ui";
import { Icon } from "@/src/components/ui/icon";
import { PhotoTile } from "@/src/components/ui/photo-tile";
import { PressableScale } from "@/src/lib/motion";
import { useColors } from "@/src/theme/colors";
import { Pressable, Text, View } from "@/src/tw";
import type { Routine } from "@/src/types/database";
import { dayLabel } from "@/src/utils/day-label";
import { getRoutineImage } from "@/src/utils/routine-image";

type Props = {
  routine: Routine;
  onPress: () => void;
  // Coach-assigned routines are read-only: no delete, shown with a "Coach" badge.
  onDelete?: () => void;
  readOnly?: boolean;
};

// Chips sit on a photo, so they're translucent white rather than the app's
// usual tinted fills (those assume a flat surface behind them).
const CHIP = "flex-row items-center gap-1 self-start rounded-full px-2.5 py-1";
const CHIP_BG = "rgba(255,255,255,0.18)";

/**
 * A routine as a photo tile: the routine's photo in the brand's cobalt
 * treatment, title and description over it, badges below. The whole tile
 * navigates; delete is its own control.
 */
export function RoutineCard({ routine, onPress, onDelete, readOnly = false }: Props) {
  const colors = useColors();
  const { t } = useTranslation();
  const day = dayLabel(routine.day_of_week, t);
  const canDelete = !readOnly && onDelete != null;

  // On web both the tile and delete render as <button>; nesting one inside the
  // other is invalid HTML and the browser re-parents the inner button, so the
  // delete control is an absolute SIBLING overlaid top-right, not a child.
  return (
    <View>
      <PressableScale onPress={onPress} accessibilityRole="button" accessibilityLabel={routine.name}>
        <PhotoTile source={getRoutineImage(routine.name)} height={136} scrim="left">
          <View className="flex-1 justify-between p-4" style={{ paddingRight: canDelete ? 48 : 16 }}>
            <View className="gap-1" style={{ maxWidth: "84%" }}>
              <DisplayText size={21} className="text-on-hero" numberOfLines={2}>
                {routine.name}
              </DisplayText>
              {routine.description != null && routine.description.length > 0 && (
                <Text className="text-sm" style={{ color: "rgba(255,255,255,0.78)" }} numberOfLines={1}>
                  {routine.description}
                </Text>
              )}
            </View>

            <View className="flex-row flex-wrap items-center gap-2">
              {readOnly && (
                <View className={CHIP} style={{ backgroundColor: colors.brandPrimary }}>
                  <Icon name="award" size={12} color={colors.onAccent} />
                  <Text className="text-xs font-bold text-on-accent">{t("coach.badge")}</Text>
                </View>
              )}
              {/* Provenance: AI-generated plans get the violet badge */}
              {!readOnly && routine.source === "ai" && (
                <View className={CHIP} style={{ backgroundColor: CHIP_BG }}>
                  <Icon name="sparkles" size={12} color="#D9C5FF" />
                  <Text className="text-xs font-bold" style={{ color: "#D9C5FF" }}>
                    {t("routines.aiBadge")}
                  </Text>
                </View>
              )}
              {day != null && (
                <View className={CHIP} style={{ backgroundColor: CHIP_BG }}>
                  <Text className="text-xs font-bold text-on-hero">{day}</Text>
                </View>
              )}
            </View>
          </View>
        </PhotoTile>
      </PressableScale>
      {canDelete && (
        <Pressable
          onPress={onDelete}
          className="absolute right-2.5 top-2.5 h-9 w-9 items-center justify-center rounded-full"
          style={{ backgroundColor: "rgba(0,0,0,0.5)" }}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={t("routines.deleteRoutine")}
        >
          <Icon name="trash" size={16} color="#fff" />
        </Pressable>
      )}
    </View>
  );
}
