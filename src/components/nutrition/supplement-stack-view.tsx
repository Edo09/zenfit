import React from "react";
import { useTranslation } from "react-i18next";

import { DisplayText, Section } from "@/src/components/ui";
import { CoachChip } from "@/src/components/nutrition/plan-source-chip";
import { useColors } from "@/src/theme/colors";
import { Text, View } from "@/src/tw";
import type {
  SupplementPlanItem,
  SupplementPlanWithDetails,
  SupplementTier,
} from "@/src/types/database";
import {
  supplementSchedule,
  visibleSupplements,
  type ResolvedDay,
} from "@/src/utils/nutrition-plan";

const TIERS: SupplementTier[] = ["base", "conditional", "optional"];

/**
 * The coach's supplement stack, laid out like a supplement-facts label: a
 * heavy rule opens each tier, each product is a flush row with its dose as the
 * big number, and the derived timing table closes it. Same grammar as the
 * nutrition plan and the diary, no boxes.
 */
export function SupplementStackView({
  plan,
  day,
  cycling,
}: {
  plan: SupplementPlanWithDetails;
  day: ResolvedDay;
  /** Only filter by day type when the nutrition plan actually cycles. */
  cycling: boolean;
}) {
  const { t } = useTranslation();
  const colors = useColors();

  const items = cycling
    ? visibleSupplements(plan.supplement_plan_items, day)
    : plan.supplement_plan_items;
  // The "horario" table is derived, never stored — group by when it's taken.
  const schedule = supplementSchedule(items);
  const hairline = { borderTopWidth: 1, borderTopColor: colors.border } as const;

  return (
    <View>
      <View className="gap-2.5 pb-5">
        <DisplayText size={24} numberOfLines={3}>
          {plan.name}
        </DisplayText>
        <CoachChip />
      </View>

      <View className="gap-8">
        {TIERS.map((tier) => {
          const rows = items.filter((i) => i.tier === tier);
          if (rows.length === 0) return null;
          return (
            <View key={tier}>
              <View style={{ height: 3, backgroundColor: colors.contentPrimary, borderRadius: 2 }} />
              <View className="flex-row items-baseline justify-between gap-3 pb-1 pt-3">
                <DisplayText size={21}>
                  {t(`supplements.tier${cap(tier)}` as "supplements.tierBase")}
                </DisplayText>
                <Text className="text-sm text-content-tertiary">
                  {t(`supplements.tier${cap(tier)}Hint` as "supplements.tierBaseHint")}
                </Text>
              </View>
              {rows.map((item) => (
                <SupplementRow key={item.id} item={item} />
              ))}
            </View>
          );
        })}

        {schedule.length > 0 && (
          <View>
            <View style={{ height: 3, backgroundColor: colors.contentPrimary, borderRadius: 2 }} />
            <DisplayText size={21} className="pb-1 pt-3">
              {t("supplements.scheduleTitle")}
            </DisplayText>
            {schedule.map((group) => (
              <View key={group.slot} className="flex-row gap-3 py-3" style={hairline}>
                <Text className="w-28 text-sm font-bold text-content-secondary">
                  {t(`supplements.timing_${group.slot}` as "supplements.timing_any")}
                </Text>
                <Text className="flex-1 text-sm text-content-primary">
                  {group.items.map((i) => i.name).join(", ")}
                </Text>
              </View>
            ))}
          </View>
        )}
      </View>

      {plan.notes != null && (
        <Section className="mt-8">
          <Text className="text-base leading-6 text-content-secondary">{plan.notes}</Text>
        </Section>
      )}
    </View>
  );
}

function SupplementRow({ item }: { item: SupplementPlanItem }) {
  const { t } = useTranslation();
  const colors = useColors();
  const timing =
    item.timing_note ??
    (item.timing_slot !== "any"
      ? t(`supplements.timing_${item.timing_slot}` as "supplements.timing_any")
      : null);
  return (
    <View
      className="flex-row items-start gap-3 py-3.5"
      style={{ borderTopWidth: 1, borderTopColor: colors.border }}
    >
      <View className="flex-1 gap-0.5">
        <Text className="text-base font-bold text-content-primary">{item.name}</Text>
        {timing != null && <Text className="text-sm text-content-secondary">{timing}</Text>}
        {item.purpose != null && (
          <Text className="text-sm text-content-tertiary">{item.purpose}</Text>
        )}
        {item.notes != null && (
          <Text className="text-sm italic text-content-tertiary">{item.notes}</Text>
        )}
      </View>
      {item.dose != null && (
        <DisplayText size={18} className="text-right" style={{ maxWidth: "42%" }} numberOfLines={2}>
          {item.dose}
        </DisplayText>
      )}
    </View>
  );
}

const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);
