import React from "react";
import { useTranslation } from "react-i18next";

import { AiChip } from "@/src/components/nutrition/plan-source-chip";
import { Button, DisplayText } from "@/src/components/ui";
import { Icon } from "@/src/components/ui/icon";
import { useIsOnline } from "@/src/lib/online";
import { useColors } from "@/src/theme/colors";
import { Text, View } from "@/src/tw";

const PERKS = ["aiNutrition.perkTargets", "aiNutrition.perkOptions", "aiNutrition.perkReview"] as const;

/**
 * The Plan pane of someone with no plan yet: an invitation to make one with
 * AI. Laid out like the plans it leads to (a heavy rule, a title, hairline
 * rows), so the first thing they see already looks like the thing they get.
 */
export function AiPlanEmpty({ onCreate }: { onCreate: () => void }) {
  const { t } = useTranslation();
  const colors = useColors();
  const online = useIsOnline();
  const hairline = { borderTopWidth: 1, borderTopColor: colors.border } as const;

  return (
    <View>
      <View style={{ height: 3, backgroundColor: colors.contentPrimary, borderRadius: 2 }} />

      <View className="gap-3 pb-5 pt-4">
        <AiChip />
        <DisplayText size={24}>{t("aiNutrition.emptyTitle")}</DisplayText>
        <Text className="text-base leading-6 text-content-secondary">
          {t("aiNutrition.emptyBody")}
        </Text>
      </View>

      {PERKS.map((key) => (
        <View key={key} className="flex-row items-center gap-3 py-3.5" style={hairline}>
          <Icon name="check" size={16} color={colors.brandAccent} />
          <Text className="flex-1 text-base text-content-primary">{t(key)}</Text>
        </View>
      ))}

      <View className="gap-3 pt-6" style={hairline}>
        <Button variant="ai" size="lg" icon="sparkles" onPress={onCreate} disabled={!online}>
          {t("aiNutrition.emptyCta")}
        </Button>
        <Text className="text-center text-xs text-content-tertiary">
          {online ? t("aiNutrition.disclaimerShort") : t("common.requiresInternet")}
        </Text>
      </View>
    </View>
  );
}
