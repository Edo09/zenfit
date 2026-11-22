import React from "react";
import { useTranslation } from "react-i18next";

import { DisplayText, type PlateSegment } from "@/src/components/ui";
import type { Palette } from "@/src/theme/colors";
import { Text, View } from "@/src/tw";
import type { MacroTotals } from "@/src/utils/calories";

export type MacroColumn = {
  key: string;
  label: string;
  grams: number;
  /** Daily target in grams; the "of N g" line is hidden when null. */
  target: number | null;
  color: string;
};

/** Protein / carbs / fat columns, each tagged with its plate color. */
export function macroColumns(
  totals: MacroTotals,
  targets: { protein: number; carbs: number; fat: number } | null,
  colors: Palette,
  t: (key: string) => string,
): MacroColumn[] {
  return [
    { key: "protein", label: t("meals.proteinName"), grams: totals.protein, target: targets?.protein ?? null, color: colors.macroProtein },
    { key: "carbs", label: t("meals.carbsName"), grams: totals.carbs, target: targets?.carbs ?? null, color: colors.macroCarbs },
    { key: "fat", label: t("meals.fatName"), grams: totals.fat, target: targets?.fat ?? null, color: colors.macroFat },
  ];
}

/**
 * What the day's calories were spent on, as plate-bar segments in kcal
 * (protein and carbs 4/g, fat 9/g), scaled so they add up to what was
 * actually logged — the label's calories and the grams can drift apart.
 */
export function plateSegmentsFor(
  totals: MacroTotals,
  consumedKcal: number,
  colors: Palette,
): PlateSegment[] {
  const p = totals.protein * 4;
  const c = totals.carbs * 4;
  const f = totals.fat * 9;
  const sum = p + c + f;
  const scale = sum > 0 ? consumedKcal / sum : 0;
  return [
    { value: p * scale, color: colors.macroProtein },
    { value: c * scale, color: colors.macroCarbs },
    { value: f * scale, color: colors.macroFat },
  ];
}

export function MacroColumns({ items }: { items: MacroColumn[] }) {
  const { t } = useTranslation();
  return (
    <View className="flex-row gap-3">
      {items.map((m) => (
        <View key={m.key} className="flex-1 gap-0.5">
          <View className="flex-row items-center gap-1.5">
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: m.color }} />
            <Text className="text-sm text-content-secondary" numberOfLines={1}>
              {m.label}
            </Text>
          </View>
          <DisplayText size={19} tabular>
            {`${Math.round(m.grams)} g`}
          </DisplayText>
          {m.target != null && (
            <Text className="text-xs text-content-tertiary">
              {t("home.ofTarget", { value: Math.round(m.target) })}
            </Text>
          )}
        </View>
      ))}
    </View>
  );
}
