import React from "react";
import { useTranslation } from "react-i18next";

import { Icon } from "@/src/components/ui/icon";
import { useColors } from "@/src/theme/colors";
import { Text, View } from "@/src/tw";
import type { NutritionPlanSource } from "@/src/types/database";

/** "Coach" tag for anything the coach assigned (plans, stacks). Cobalt: it is a
 *  person's work, and cobalt is the brand's own color. */
export function CoachChip() {
  const { t } = useTranslation();
  const colors = useColors();
  return (
    <View
      className="flex-row items-center gap-1.5 self-start rounded-full px-2.5 py-1"
      style={{ backgroundColor: colors.brandPrimary }}
    >
      <Icon name="award" size={12} color={colors.onAccent} />
      <Text className="text-xs font-bold text-on-accent">{t("coach.badge")}</Text>
    </View>
  );
}

/** "AI" tag for a plan the client made with the AI builder. Violet is the AI
 *  family and appears nowhere else. */
export function AiChip() {
  const { t } = useTranslation();
  const colors = useColors();
  return (
    <View className="flex-row items-center gap-1.5 self-start rounded-full border border-brand-accent-border bg-brand-accent-soft px-2.5 py-1">
      <Icon name="sparkles" size={12} color={colors.brandAccent} />
      <Text className="text-xs font-bold text-brand-accent">{t("aiNutrition.badge")}</Text>
    </View>
  );
}

/** Whichever tag says where a plan came from. */
export function PlanSourceChip({ source }: { source: NutritionPlanSource }) {
  return source === "ai" ? <AiChip /> : <CoachChip />;
}
