import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import React, { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { RefreshControl } from "react-native";

import { DiaryEntry, DiarySlot } from "@/src/components/diary-slot";
import { NutritionPlanView } from "@/src/components/nutrition/nutrition-plan-view";
import { SupplementStackView } from "@/src/components/nutrition/supplement-stack-view";
import {
  MacroColumns,
  macroColumns,
  plateSegmentsFor,
} from "@/src/components/macro-columns";
import {
  ConfirmDialog,
  DisplayText,
  ErrorState,
  Icon,
  LoadingBlock,
  PlateBar,
  Screen,
  ScreenTitle,
  SegmentedControl,
  useToast,
} from "@/src/components/ui";
import { useAuth } from "@/src/hooks/use-auth";
import { useMeals } from "@/src/hooks/use-meals";
import { useNutritionPlan } from "@/src/hooks/use-nutrition-plan";
import { useProfile } from "@/src/hooks/use-profile";
import { usePullToRefresh } from "@/src/hooks/use-pull-to-refresh";
import { useRefreshOnFocus } from "@/src/hooks/use-refresh-on-focus";
import { useSupplementPlan } from "@/src/hooks/use-supplement-plan";
import { PressableScale, slideEnter } from "@/src/lib/motion";
import { useColors } from "@/src/theme/colors";
import { Pressable, ScrollView, Text, View } from "@/src/tw";
import { AnimatedView } from "@/src/tw/animated";
import type {
  MealItem,
  MealType,
  NutritionPlanMeal,
  NutritionPlanOption,
} from "@/src/types/database";
import {
  caloriesConsumed,
  macroTargets,
  macroTotals,
  recommendedCalorieGoal,
} from "@/src/utils/calories";
import { addDays, formatDayLabel, toDateKey } from "@/src/utils/dates";
import { MEAL_SLOTS } from "@/src/utils/meal-slots";
import { mealTypeToDiarySlot, visibleItems } from "@/src/utils/nutrition-plan";

type Pane = "plan" | "supplements" | "diary";

// What each part of this tab reads. Refreshed quietly, and only if stale, when
// the tab regains focus.
const PLAN_QUERIES = [["nutrition-plan"], ["supplement-plan"]] as const;
const DIARY_QUERIES = [["meals"]] as const;

/**
 * The Nutrición tab. One pane for a self-serve client — their diary, exactly as
 * it always was — and up to three once a coach assigns something:
 *
 *   Plan        — the coach's protocol for today's day type
 *   Suplementos — the coach's stack, assigned SEPARATELY (a client may have
 *                 either, both, or neither)
 *   Diario      — the client's own log
 *
 * The segmented control only appears when there's a second pane to switch to,
 * and a pane is never offered with nothing behind it.
 */
export default function NutritionScreen() {
  const { t } = useTranslation();
  const plan = useNutritionPlan();
  const supplements = useSupplementPlan();
  const planPull = usePullToRefresh(plan.refresh, plan.refreshing);
  const supplementsPull = usePullToRefresh(supplements.refresh, supplements.refreshing);
  useRefreshOnFocus(PLAN_QUERIES);

  const hasPlan = plan.plan != null;
  const hasSupplements = supplements.plan != null;

  // Seeded from what exists; after the first tap the client's choice wins, so a
  // refetch can't yank the pane out from under them. Clamped to the panes that
  // are actually available — a plan the coach archives mid-session falls back
  // to the diary rather than rendering an empty screen.
  const [pane, setPane] = useState<Pane | null>(null);
  const available: Pane[] = [
    ...(hasPlan ? (["plan"] as const) : []),
    ...(hasSupplements ? (["supplements"] as const) : []),
    "diary",
  ];
  const resolvedPane: Pane =
    pane != null && available.includes(pane) ? pane : available[0];

  // Hand the prescription to the existing add-food screen rather than writing a
  // macro-less row: plan foods carry no numbers, so the photo + AI estimator is
  // what makes the diary entry honest. planOptionId rides along as the
  // adherence link.
  const registerOption = (meal: NutritionPlanMeal, option: NutritionPlanOption) => {
    const foods = visibleItems(option, plan.day);
    router.push({
      pathname: "/(tabs)/meals/create",
      params: {
        mealType: mealTypeToDiarySlot(meal.meal_type),
        date: toDateKey(),
        // The first visible food seeds the name; the client edits it to match
        // what they actually plated before the photo goes in.
        prefillName: foods[0]?.name ?? "",
        planOptionId: option.id,
      },
    });
  };

  // Scrolls with the content: only the top navigation strip stays pinned.
  const header = (
    <>
      <ScreenTitle
        title={available.length > 1 ? t("nutritionPlan.tabTitle") : t("meals.diary")}
      />
      {available.length > 1 && (
        <View className="pb-3">
          <SegmentedControl
            segments={available.map((key) => ({
              key,
              label: t(
                key === "plan"
                  ? "nutritionPlan.segmentPlan"
                  : key === "supplements"
                    ? "nutritionPlan.segmentSupplements"
                    : "nutritionPlan.segmentDiary",
              ),
            }))}
            value={resolvedPane}
            onChange={(k) => setPane(k as Pane)}
          />
        </View>
      )}
    </>
  );

  return (
    <View className="flex-1 bg-brand-dark">
      {resolvedPane === "plan" && plan.plan != null ? (
        <Screen
          refreshing={planPull.refreshing}
          onRefresh={planPull.onRefresh}
          contentContainerClassName="px-5 pt-0 pb-32 gap-3"
        >
          {header}
          <NutritionPlanView
            plan={plan.plan}
            day={plan.day}
            autoDay={plan.autoDay}
            overridden={plan.overridden}
            onSelectDay={plan.setViewDay}
            onRegister={registerOption}
          />
        </Screen>
      ) : resolvedPane === "supplements" && supplements.plan != null ? (
        <Screen
          refreshing={supplementsPull.refreshing}
          onRefresh={supplementsPull.onRefresh}
          contentContainerClassName="px-5 pt-0 pb-32 gap-3"
        >
          {header}
          <SupplementStackView
            plan={supplements.plan}
            day={plan.day}
            cycling={plan.plan?.day_cycling ?? false}
          />
        </Screen>
      ) : (
        <DiaryPane header={header} />
      )}
    </View>
  );
}

// The diary itself — date navigation, day summary, per-slot entries, the
// add-food FAB and photo logging. Unchanged behaviour; it just no longer owns
// the screen header.
function DiaryPane({ header }: { header: React.ReactNode }) {
  const colors = useColors();
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const { user } = useAuth();
  const { profile } = useProfile(user?.id);
  const { meals, loading, error, refreshing, refresh, removeDiaryItem } = useMeals();
  const pull = usePullToRefresh(refresh, refreshing);
  useRefreshOnFocus(DIARY_QUERIES);

  // Date navigation. todayKey is recomputed per render so the diary heals
  // itself across midnight (label flips to a date, "›" re-enables).
  const [dateKey, setDateKey] = useState(() => toDateKey());
  const [direction, setDirection] = useState<1 | -1>(1);
  const todayKey = toDateKey();
  const onToday = dateKey === todayKey;

  const [pendingRemove, setPendingRemove] = useState<MealItem | null>(null);

  const goToDay = (delta: 1 | -1) => {
    Haptics.selectionAsync().catch(() => {});
    setDirection(delta);
    setDateKey((k) => {
      const next = addDays(k, delta);
      return next > todayKey ? k : next; // forward capped at today
    });
  };

  const jumpToToday = () => {
    setDirection(1);
    setDateKey(todayKey);
  };

  const dayMeals = useMemo(() => meals.filter((m) => m.date === dateKey), [meals, dateKey]);

  // Flatten items across ALL meals of (date, slot) — legacy multi-meal slots
  // merge naturally. mealId kept per entry so removal cleans the right container.
  const bySlot = useMemo(() => {
    const map: Record<MealType, DiaryEntry[]> = {
      breakfast: [],
      lunch: [],
      dinner: [],
      snack: [],
    };
    for (const meal of dayMeals) {
      const assigned = meal.assigned_by != null;
      for (const item of meal.meal_items) {
        map[meal.meal_type].push({ item, mealId: meal.id, assigned });
      }
    }
    for (const slot of MEAL_SLOTS) {
      map[slot].sort((a, b) => a.item.created_at.localeCompare(b.item.created_at));
    }
    return map;
  }, [dayMeals]);

  const consumed = caloriesConsumed(dayMeals);
  const goal = profile?.calorie_goal ?? recommendedCalorieGoal(profile);
  const numberLocale = i18n.language === "es" ? "es-ES" : "en-US";
  const kcalFmt = (v: number) => Math.round(v).toLocaleString(numberLocale);

  const dayItems = useMemo(() => dayMeals.flatMap((m) => m.meal_items), [dayMeals]);
  const totals = macroTotals(dayMeals);
  const targets = macroTargets(goal);
  const left = goal != null ? goal - consumed : null;

  const openAdd = (slot: MealType) =>
    router.push({
      pathname: "/(tabs)/meals/create",
      params: { mealType: slot, date: dateKey },
    });

  const handleConfirmRemove = async () => {
    const target = pendingRemove;
    setPendingRemove(null);
    if (target == null) return;
    try {
      await removeDiaryItem(target.id);
      toast.show({ type: "success", message: t("meals.itemRemoved") });
    } catch {
      toast.show({ type: "error", message: t("common.somethingWentWrong") });
    }
  };

  if (loading && meals.length === 0) {
    return (
      <View className="flex-1 bg-brand-dark px-5">
        {header}
        <LoadingBlock />
      </View>
    );
  }

  if (error && meals.length === 0) {
    return (
      <View className="flex-1 bg-brand-dark px-5">
        {header}
        <ErrorState onRetry={refresh} />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-brand-dark">
      <ScrollView
        contentContainerClassName="px-5 pt-0 pb-32"
        refreshControl={
          <RefreshControl
            refreshing={pull.refreshing}
            onRefresh={pull.onRefresh}
            tintColor={colors.brandPrimary}
            colors={[colors.brandPrimary]}
            progressBackgroundColor={colors.surface}
          />
        }
      >
        {header}
      {/* ‹ Today › */}
      <View className="flex-row items-center justify-between pb-3">
        <PressableScale
          haptic
          onPress={() => goToDay(-1)}
          accessibilityRole="button"
          accessibilityLabel={t("meals.previousDay")}
          className="h-10 w-10 items-center justify-center rounded-full border border-border-strong"
        >
          <Icon name="chevron-left" size={20} color={colors.contentSecondary} />
        </PressableScale>
        <Pressable
          onPress={onToday ? undefined : jumpToToday}
          accessibilityRole="button"
          className="items-center"
        >
          <DisplayText size={18}>{formatDayLabel(dateKey, i18n.language, t)}</DisplayText>
          {!onToday && (
            <Text className="text-xs font-bold text-brand-primary-dark">
              {t("meals.backToToday")}
            </Text>
          )}
        </Pressable>
        <PressableScale
          haptic
          onPress={() => goToDay(1)}
          disabled={onToday}
          accessibilityRole="button"
          accessibilityLabel={t("meals.nextDay")}
          className={`h-10 w-10 items-center justify-center rounded-full border border-border-strong ${onToday ? "opacity-30" : ""}`}
        >
          <Icon name="chevron-right" size={20} color={colors.contentSecondary} />
        </PressableScale>
      </View>

        {/* Keyed by date: day changes slide in from the travel direction */}
        <AnimatedView key={dateKey} entering={slideEnter(direction)} className="pt-3">
          {/* Day summary — calories, the plate bar, and the macro columns */}
          <View className="gap-1">
            <View className="flex-row items-baseline gap-2">
              <DisplayText size={52} tabular numberOfLines={1} adjustsFontSizeToFit>
                {kcalFmt(consumed)}
              </DisplayText>
              <Text className="text-base font-medium text-content-secondary">
                {t("meals.kcal")}
              </Text>
            </View>
            {left != null && (
              <Text
                className="text-sm font-bold"
                style={{ color: left < 0 ? colors.error : colors.success }}
              >
                {left < 0
                  ? t("meals.kcalOver", { kcal: kcalFmt(consumed - (goal ?? 0)) })
                  : t("meals.kcalLeft", { kcal: kcalFmt(left) })}
              </Text>
            )}
          </View>

          <View className="mt-4">
            <PlateBar segments={plateSegmentsFor(totals, consumed, colors)} total={goal ?? 0} />
          </View>
          <View className="mt-4">
            <MacroColumns items={macroColumns(totals, targets, colors, t)} />
          </View>

          {dayItems.length === 0 && goal == null && (
            <Text className="mt-4 text-sm text-content-tertiary">
              {t("home.setCalorieGoalHint")}
            </Text>
          )}

          <View className="mt-8 gap-8">
            {MEAL_SLOTS.map((slot) => (
              <DiarySlot
                key={slot}
                slot={slot}
                entries={bySlot[slot]}
                onAdd={() => openAdd(slot)}
                onEdit={(entry) =>
                  router.push({
                    pathname: "/(tabs)/meals/edit",
                    params: { itemId: entry.item.id },
                  })
                }
                onRemove={(entry) => setPendingRemove(entry.item)}
              />
            ))}
          </View>
        </AnimatedView>
      </ScrollView>

      <ConfirmDialog
        visible={pendingRemove != null}
        destructive
        title={t("meals.removeFoodItem")}
        message={
          pendingRemove != null
            ? t("meals.removeConfirm", { name: pendingRemove.name })
            : undefined
        }
        confirmLabel={t("common.remove")}
        onConfirm={handleConfirmRemove}
        onClose={() => setPendingRemove(null)}
      />
    </View>
  );
}
