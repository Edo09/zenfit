import React from "react";
import { useTranslation } from "react-i18next";

import { Ring } from "@/src/components/progress/ring";
import { CapsLabel, ChevronStack, DisplayText } from "@/src/components/ui";
import { Icon, type IconName } from "@/src/components/ui/icon";
import { WeekStrip } from "@/src/components/week-strip";
import { kgToUnit, useWeightUnit } from "@/src/lib/weight-unit";
import { useColors } from "@/src/theme/colors";
import { Pressable, Text, View } from "@/src/tw";
import {
  DAY_LONG_KEYS,
  formatMinutes,
  type DayDot,
  type Periodo,
  type WeekPill,
} from "@/src/utils/progress";

const TABULAR = { fontVariant: ["tabular-nums" as const] };

type HeroData = {
  done: number;
  plan: number;
  streak: number;
  dots: DayDot[];
  pills: WeekPill[];
  best: { year: number; month: number; done: number } | null;
  minutes: number;
  kcal: number;
  volumeKg: number;
};

type HeroCardProps = {
  periodo: Periodo;
  hero: HeroData;
  firstRun: boolean;
  onLogFirst: () => void;
};

// "Am I on plan this week?" — compliance ring against the declared plan, the
// seven days (week) or week pills (month), plus the trained / burned / volume
// trio. No panel: it sits on the canvas like the rest of the screen.
export function HeroCard({ periodo, hero, firstRun, onLogFirst }: HeroCardProps) {
  const colors = useColors();
  const { t, i18n } = useTranslation();
  const locale = i18n.language === "es" ? "es-ES" : "en-US";
  const unit = useWeightUnit();

  const frac = hero.plan > 0 ? hero.done / hero.plan : 0;

  const monthName = new Date().toLocaleDateString(locale, { month: "long" });
  const title = firstRun
    ? t("progress.empiezaPlan")
    : periodo === "week"
      ? t("progress.estaSemana")
      : t("progress.esteMes", { mes: monthName });

  const nextPlanIdx = hero.dots.findIndex((d) => d.mode === "plan");
  const remaining = Math.max(0, hero.plan - hero.done);
  let subtitle: string;
  if (firstRun) {
    subtitle = t("progress.emptyHero", { count: hero.plan });
  } else if (periodo === "month") {
    subtitle = t("progress.planMensual", { done: hero.done, plan: hero.plan });
    if (hero.best != null) {
      const bestName = new Date(hero.best.year, hero.best.month, 1).toLocaleDateString(
        locale,
        { month: "long" },
      );
      subtitle += ` ${t("progress.mejorMes", { mes: bestName, count: hero.best.done })}`;
    }
  } else if (remaining === 0) {
    subtitle = t("progress.planCumplido", { done: hero.done, plan: hero.plan });
  } else if (remaining === 1 && nextPlanIdx >= 0) {
    subtitle = t("progress.faltaSesion", {
      dia: t(`daysLong.${DAY_LONG_KEYS[nextPlanIdx]}`).toLowerCase(),
    });
  } else if (remaining === 1) {
    subtitle = t("progress.faltaSesionSinDia");
  } else {
    subtitle = t("progress.faltanSesiones", { count: remaining });
  }

  const todayIndex = (new Date().getDay() + 6) % 7;

  return (
    <View className="gap-5 pb-6">
      <View className="flex-row items-center gap-4">
        <Ring frac={frac} color={colors.brandPrimary} trackColor={colors.surfaceElevated}>
          <DisplayText size={22} weight="extrabold" tabular>
            {`${hero.done}/${hero.plan}`}
          </DisplayText>
          <CapsLabel size={9}>{t("progress.sesiones")}</CapsLabel>
        </Ring>

        <View className="flex-1 gap-1.5">
          <DisplayText size={19}>{title}</DisplayText>
          <Text className="text-[14px] leading-5 text-content-secondary">{subtitle}</Text>
          {hero.streak > 0 && !firstRun && (
            <View className="flex-row">
              <View
                className="flex-row items-center gap-2 rounded-full px-3 py-1.5"
                style={{ backgroundColor: colors.brandPrimarySoft }}
              >
                <ChevronStack
                  count={hero.streak}
                  width={14}
                  color={colors.brandPrimaryDark}
                  dimColor={colors.surfaceElevated}
                />
                <Text className="text-xs font-bold text-brand-primary-dark" style={TABULAR}>
                  {t("progress.racha", { count: hero.streak })}
                </Text>
              </View>
            </View>
          )}
          {firstRun && (
            <Pressable onPress={onLogFirst} accessibilityRole="button" hitSlop={8}>
              <Text className="text-[14px] font-bold" style={{ color: colors.brandPrimaryDark }}>
                {t("progress.primerEntreno")}
              </Text>
            </Pressable>
          )}
        </View>
      </View>

      {!firstRun && periodo === "week" && (
        <WeekStrip dots={hero.dots} todayIndex={todayIndex} />
      )}

      {!firstRun && periodo === "month" && (
        <View className="flex-row gap-2">
          {hero.pills.map((pill) => (
            <View
              key={pill.n}
              className="flex-1 items-center gap-0.5 rounded-2xl py-2"
              style={{
                backgroundColor: colors.surfaceElevated,
                borderWidth: 1.5,
                borderColor: pill.current ? colors.brandPrimary : "transparent",
              }}
            >
              <Text className="font-semibold text-content-tertiary" style={{ fontSize: 11 }}>
                {t("progress.semPill", { n: pill.n })}
              </Text>
              <DisplayText
                size={14}
                tabular
                style={pill.done >= pill.plan ? { color: colors.brandPrimaryDark } : undefined}
              >
                {`${pill.done}/${pill.plan}`}
              </DisplayText>
            </View>
          ))}
        </View>
      )}

      {!firstRun && (
        <View className="flex-row pt-5" style={{ borderTopWidth: 1, borderTopColor: colors.border }}>
          <TrioStat
            icon="clock"
            value={formatMinutes(hero.minutes)}
            label={t("progress.entrenados")}
          />
          <View style={{ width: 1, backgroundColor: colors.border }} />
          <TrioStat
            icon="flame"
            value={Math.round(hero.kcal).toLocaleString(locale)}
            label={t("progress.kcalQuemadas")}
          />
          <View style={{ width: 1, backgroundColor: colors.border }} />
          <TrioStat
            icon="dumbbell"
            value={Math.round(kgToUnit(hero.volumeKg, unit)).toLocaleString(locale)}
            label={t("progress.kgVolumen", { unit })}
          />
        </View>
      )}
    </View>
  );
}

function TrioStat({ icon, value, label }: { icon: IconName; value: string; label: string }) {
  const colors = useColors();
  return (
    <View className="flex-1 items-center gap-0.5">
      <Icon name={icon} size={15} color={colors.brandPrimaryDark} />
      <DisplayText size={18} tabular>
        {value}
      </DisplayText>
      <Text className="text-xs text-content-tertiary" numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}
