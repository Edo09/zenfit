import React from "react";
import { useTranslation } from "react-i18next";

import { Icon } from "@/src/components/ui/icon";
import { useColors } from "@/src/theme/colors";
import { Text, View } from "@/src/tw";
import type { DayDot } from "@/src/utils/progress";

const DAY_KEYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;

/**
 * Monday → Sunday at a glance. Done = cobalt disc with a check, today (not
 * yet trained) = cobalt ring, a planned session = dashed ring, a rest day =
 * a small dot. The shape differs per state, so it never relies on color
 * alone.
 */
export function WeekStrip({ dots, todayIndex }: { dots: DayDot[]; todayIndex: number }) {
  const { t } = useTranslation();
  const colors = useColors();

  return (
    <View className="flex-row justify-between">
      {dots.map((dot, i) => {
        const isToday = i === todayIndex;
        return (
          <View key={DAY_KEYS[i]} className="items-center gap-2" style={{ width: 40 }}>
            <Text
              className={isToday ? "font-bold text-content-primary" : "font-medium text-content-tertiary"}
              style={{ fontSize: 12 }}
              numberOfLines={1}
            >
              {t(`days.${DAY_KEYS[i]}`)}
            </Text>
            <View className="h-8 w-8 items-center justify-center">
              {dot.mode === "done" ? (
                <View
                  className="h-8 w-8 items-center justify-center rounded-full"
                  style={{ backgroundColor: colors.brandPrimary }}
                >
                  <Icon name="check" size={16} color={colors.onAccent} strokeWidth={2.6} />
                </View>
              ) : dot.mode === "today" ? (
                <View
                  className="h-8 w-8 rounded-full"
                  style={{ borderWidth: 2.5, borderColor: colors.brandPrimaryDark }}
                />
              ) : dot.mode === "plan" ? (
                <View
                  className="h-8 w-8 rounded-full"
                  style={{ borderWidth: 1.5, borderColor: colors.borderStrong, borderStyle: "dashed" }}
                />
              ) : (
                <View
                  className="rounded-full"
                  style={{ width: 6, height: 6, backgroundColor: colors.contentMuted }}
                />
              )}
            </View>
          </View>
        );
      })}
    </View>
  );
}
