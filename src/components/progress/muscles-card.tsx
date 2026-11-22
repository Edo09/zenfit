import React, { useState } from "react";
import { useTranslation } from "react-i18next";

import { BodyMap, BODY_REGIONS, useHeatColor, type BodyRegion } from "@/src/components/body-map/body-map";
import { DisplayText, Section } from "@/src/components/ui";
import { useColors } from "@/src/theme/colors";
import { Text, View } from "@/src/tw";
import type { MuscleAlert, MuscleRow, Periodo } from "@/src/utils/progress";
import { Icon } from "@/src/components/ui/icon";

const TABULAR = { fontVariant: ["tabular-nums" as const] };

type MusclesCardProps = {
  periodo: Periodo;
  rows: MuscleRow[];
  alert: MuscleAlert | null;
};

// Diagnosis card: raw logs → "what am I neglecting". The muscle map shows the
// window's volume as a heat map (cobalt = more sets); amber marks a group under
// 25% of the leader, or the one the alert below is about; the "other" bucket is
// informational and never flagged. Tap a muscle for its sets. The bars underneath
// carry the same numbers as text. No LLM anywhere.
export function MusclesCard({ periodo, rows, alert }: MusclesCardProps) {
  const colors = useColors();
  const { t } = useTranslation();
  const [picked, setPicked] = useState<BodyRegion | null>(null);
  const heat = useHeatColor();

  if (rows.length === 0) return null;

  const max = Math.max(...rows.map((r) => r.sets), 1);
  const groupName = (group: string) => t(`progress.musculo_${group}`);

  // Heat map inputs: sets per region relative to the leader, and the regions
  // to flag. Regions with no sets stay neutral (untrained in this window).
  const setsByRegion = new Map(rows.map((r) => [r.group, r.sets]));
  const intensity: Partial<Record<BodyRegion, number>> = {};
  const weakRegions: BodyRegion[] = [];
  for (const region of BODY_REGIONS) {
    const sets = setsByRegion.get(region) ?? 0;
    intensity[region] = sets / max;
    if (sets > 0 && sets < 0.25 * max) weakRegions.push(region);
  }
  if (alert != null && alert.group !== "other" && !weakRegions.includes(alert.group)) {
    weakRegions.push(alert.group);
  }
  const pickedSets = picked != null ? (setsByRegion.get(picked) ?? 0) : 0;

  return (
    <Section>
      <View className="flex-row items-center justify-between">
        <DisplayText size={17}>{t("progress.gruposMusculares")}</DisplayText>
        <Text className="text-[11px] text-content-muted">
          {periodo === "week" ? t("progress.ultimos14") : t("progress.ultimos30")}
        </Text>
      </View>

      <View className="items-center gap-3 py-1">
        <BodyMap
          height={236}
          intensity={intensity}
          weak={weakRegions}
          highlight={picked}
          onPressRegion={(region) => setPicked((cur) => (cur === region ? null : region))}
          accessibilityLabel={t("progress.gruposMusculares")}
        />

        {/* Caption: the tapped muscle's numbers, else the legend */}
        {picked != null ? (
          <Text className="text-center text-sm font-bold text-content-primary">
            {groupName(picked)}
            <Text className="font-medium text-content-secondary">
              {": "}
              {pickedSets > 0 ? t("progress.setsCount", { count: pickedSets }) : t("progress.mapNoSets")}
            </Text>
          </Text>
        ) : (
          <View className="items-center gap-2">
            <View className="flex-row items-center gap-2">
              <Text className="text-xs text-content-tertiary">{t("progress.mapLess")}</Text>
              <View className="flex-row gap-0.5">
                {[0.15, 0.4, 0.65, 0.9].map((level) => (
                  <View
                    key={level}
                    className="rounded-sm"
                    style={{ width: 14, height: 10, backgroundColor: heat(level) }}
                  />
                ))}
              </View>
              <Text className="text-xs text-content-tertiary">{t("progress.mapMore")}</Text>
              {weakRegions.length > 0 && (
                <>
                  <View
                    className="ml-2 rounded-sm"
                    style={{ width: 14, height: 10, backgroundColor: colors.warning }}
                  />
                  <Text className="text-xs text-content-tertiary">{t("progress.mapWeak")}</Text>
                </>
              )}
            </View>
            <Text className="text-xs text-content-muted">{t("progress.mapTapHint")}</Text>
          </View>
        )}
      </View>

      <View className="gap-2.5">
        {rows.map((row) => {
          const weak = row.group !== "other" && row.sets < 0.25 * max;
          return (
            <View key={row.group} className="flex-row items-center gap-2">
              <Text className="w-[66px] text-xs font-medium text-content-secondary">
                {groupName(row.group)}
              </Text>
              <View className="h-2.5 flex-1 overflow-hidden rounded-full bg-brand-dark">
                <View
                  className={weak ? "h-full rounded-full bg-warning" : "h-full rounded-full bg-brand-secondary"}
                  style={{ width: `${Math.max(4, (row.sets / max) * 100)}%` }}
                />
              </View>
              <Text
                className="w-14 text-right text-[11px] text-content-tertiary"
                style={TABULAR}
              >
                {t("progress.setsCount", { count: row.sets })}
              </Text>
            </View>
          );
        })}
      </View>

      {alert != null && (
        <View className="flex-row items-start gap-2 rounded-2xl bg-warning-soft px-3 py-2.5">
          <Icon name="activity" size={15} color={colors.warning} />
          <Text className="flex-1 text-xs leading-4 text-warning">
            {alert.kind === "recency" ? (
              <>
                <Text className="text-xs font-bold text-warning">
                  {groupName(alert.group)}
                </Text>
                {alert.routineDayKey != null
                  ? t("progress.sinEstimuloSugerencia", {
                      count: alert.days,
                      dia: t(`daysLong.${alert.routineDayKey}`).toLowerCase(),
                    })
                  : t("progress.sinEstimulo", { count: alert.days })}
              </>
            ) : (
              <>
                <Text className="text-xs font-bold text-warning">
                  {groupName(alert.group)}
                </Text>
                {t("progress.desbalance")}
              </>
            )}
          </Text>
        </View>
      )}
    </Section>
  );
}
