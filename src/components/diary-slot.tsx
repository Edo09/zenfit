import { Image } from "expo-image";
import React from "react";
import { useTranslation } from "react-i18next";

import { DisplayText } from "@/src/components/ui";
import { Icon } from "@/src/components/ui/icon";
import { enter, exit } from "@/src/lib/motion";
import { mealPhotoUrl } from "@/src/services/meal-photos";
import { useColors } from "@/src/theme/colors";
import { Pressable, Text, View } from "@/src/tw";
import { AnimatedView } from "@/src/tw/animated";
import type { MealItem, MealType } from "@/src/types/database";

// `assigned` marks items that belong to a coach-assigned meal — read-only.
export type DiaryEntry = { item: MealItem; mealId: string; assigned?: boolean };

type Props = {
  slot: MealType;
  entries: DiaryEntry[];
  onAdd: () => void;
  onEdit: (entry: DiaryEntry) => void;
  onRemove: (entry: DiaryEntry) => void;
};

/**
 * One meal, laid out like a food label: a heavy ink rule opens the section,
 * then the slot name with its kcal total, hairline-separated food rows, and
 * an "add" row. The rule's weight is the information — it marks where one
 * meal ends and the next begins — so there are no boxes around anything.
 */
export function DiarySlot({ slot, entries, onAdd, onEdit, onRemove }: Props) {
  const colors = useColors();
  const { t, i18n } = useTranslation();
  const slotLabel = t(`meals.${slot}`, { defaultValue: slot });
  const kcal = entries.reduce((sum, e) => sum + e.item.calories, 0);
  const kcalFmt = Math.round(kcal).toLocaleString(i18n.language === "es" ? "es-ES" : "en-US");

  return (
    <View>
      <View style={{ height: 3, backgroundColor: colors.contentPrimary, borderRadius: 2 }} />

      <View className="flex-row items-baseline justify-between pb-1 pt-3">
        <DisplayText size={21} className="capitalize">
          {slotLabel}
        </DisplayText>
        {entries.length > 0 && (
          <View className="flex-row items-baseline gap-1">
            <DisplayText size={21} tabular>
              {kcalFmt}
            </DisplayText>
            <Text className="text-xs text-content-tertiary">{t("meals.kcal")}</Text>
          </View>
        )}
      </View>

      {entries.map((entry) => (
        <AnimatedView key={entry.item.id} entering={enter()} exiting={exit()}>
          {/* Tapping the row opens the item editor (assigned items are read-only).
              Delete is an absolute sibling, NOT nested in the row's pressable —
              a nested <button> on web re-parents and shifts the row out of place. */}
          <View style={{ borderTopWidth: 1, borderTopColor: colors.border }}>
            <Pressable
              onPress={entry.assigned ? undefined : () => onEdit(entry)}
              accessibilityRole={entry.assigned ? undefined : "button"}
              className="flex-row items-center gap-3 py-3.5"
            >
              {entry.item.photo_path != null && (
                <Image
                  source={{ uri: mealPhotoUrl(entry.item.photo_path) }}
                  style={{ width: 52, height: 52, borderRadius: 14 }}
                  contentFit="cover"
                  transition={200}
                  cachePolicy="disk"
                />
              )}
              <View className="flex-1 gap-1">
                <View className="flex-row items-center gap-2">
                  <Text
                    className="shrink text-base font-bold text-content-primary"
                    numberOfLines={1}
                  >
                    {entry.item.name}
                  </Text>
                  {entry.assigned && (
                    <View className="flex-row items-center gap-1 rounded-full bg-brand-primary px-2 py-0.5">
                      <Icon name="award" size={10} color={colors.onAccent} />
                      <Text className="text-2xs font-bold text-on-accent">{t("coach.badge")}</Text>
                    </View>
                  )}
                </View>
                {entry.item.portion != null && entry.item.portion !== "" && (
                  <Text className="text-sm text-content-tertiary">{entry.item.portion}</Text>
                )}
                <View className="flex-row flex-wrap items-center gap-x-3">
                  <MacroTag
                    label={t("meals.proteinName")}
                    grams={entry.item.protein_g}
                    color={colors.macroProtein}
                  />
                  <MacroTag
                    label={t("meals.carbsName")}
                    grams={entry.item.carbs_g}
                    color={colors.macroCarbs}
                  />
                  <MacroTag
                    label={t("meals.fatName")}
                    grams={entry.item.fat_g}
                    color={colors.macroFat}
                  />
                </View>
              </View>
              <View className={`items-end ${!entry.assigned ? "pr-6" : ""}`}>
                <DisplayText size={19} tabular>
                  {entry.item.calories}
                </DisplayText>
                <Text className="text-2xs text-content-tertiary">{t("meals.kcal")}</Text>
              </View>
            </Pressable>
            {!entry.assigned && (
              <Pressable
                onPress={() => onRemove(entry)}
                className="absolute bottom-0 right-0 top-0 justify-center pl-2"
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel={t("meals.removeFoodItem")}
              >
                <Icon name="trash" size={16} color={colors.contentMuted} />
              </Pressable>
            )}
          </View>
        </AnimatedView>
      ))}

      {/* The slot's add row — also its empty state */}
      <Pressable
        onPress={onAdd}
        accessibilityRole="button"
        accessibilityLabel={t("meals.addToSlot", { slot: slotLabel })}
        className="flex-row items-center gap-3 py-3.5"
        style={entries.length > 0 ? { borderTopWidth: 1, borderTopColor: colors.border } : undefined}
      >
        <View
          className="h-9 w-9 items-center justify-center rounded-full"
          style={{ backgroundColor: colors.brandPrimarySoft }}
        >
          <Icon name="camera" size={16} color={colors.brandPrimaryDark} />
        </View>
        <Text className="text-base font-bold text-brand-primary-dark">
          {t("meals.addToSlot", { slot: slotLabel })}
        </Text>
      </Pressable>
    </View>
  );
}

function MacroTag({ label, grams, color }: { label: string; grams: number; color: string }) {
  return (
    <Text className="text-xs font-semibold" style={{ color, fontVariant: ["tabular-nums"] }}>
      {label} {grams}g
    </Text>
  );
}
