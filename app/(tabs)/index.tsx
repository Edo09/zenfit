import { router } from "expo-router";
import React from "react";
import { useTranslation } from "react-i18next";

import { AIPlanCard } from "@/src/components/ai-plan-card";
import { MacroColumns, macroColumns, plateSegmentsFor } from "@/src/components/macro-columns";
import {
  Button,
  ChevronStack,
  DisplayText,
  ErrorState,
  Field,
  Icon,
  LoadingBlock,
  PlateBar,
  Screen,
  SectionHeader,
} from "@/src/components/ui";
import { WeekStrip } from "@/src/components/week-strip";
import { useAuth } from "@/src/hooks/use-auth";
import { useMeals } from "@/src/hooks/use-meals";
import { useProfile } from "@/src/hooks/use-profile";
import { useProgress } from "@/src/hooks/use-progress";
import { usePullToRefresh } from "@/src/hooks/use-pull-to-refresh";
import { useRefreshOnFocus } from "@/src/hooks/use-refresh-on-focus";
import { useRoutines } from "@/src/hooks/use-routines";
import { enterFade } from "@/src/lib/motion";
import { pushInTab } from "@/src/lib/nav";
import { useLightStatusBar } from "@/src/lib/status-bar";
import { useColors } from "@/src/theme/colors";
import { Pressable, Text, View } from "@/src/tw";
import { AnimatedView } from "@/src/tw/animated";
import {
  caloriesConsumed,
  estimateCaloriesBurned,
  macroTargets,
  macroTotals,
  recommendedCalorieGoal,
} from "@/src/utils/calories";
import { addDays, formatDayLabel, toDateKey } from "@/src/utils/dates";
import { dayLabel } from "@/src/utils/day-label";
import { MEAL_SLOTS, suggestedSlot } from "@/src/utils/meal-slots";
import { mondayOf, weekDayDots, weeklyStreak } from "@/src/utils/progress";
import { estimateMinutes, pickUpNext, totalSets } from "@/src/utils/up-next";

// What Home reads. Refreshed quietly, and only if stale, when the tab regains focus.
const HOME_QUERIES = [["meals"], ["progress"], ["routines"]] as const;

export default function HomeScreen() {
  const colors = useColors();
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const meals = useMeals();
  const progress = useProgress();
  const routinesData = useRoutines();
  const { profile } = useProfile(user?.id);
  useLightStatusBar();

  const { todaysMeals } = meals;
  const { todaysLogs, logs } = progress;
  const { routines, assignedRoutines, myRoutines } = routinesData;

  // Daily calorie KPIs — recompute whenever today's meals/logs change, so
  // logging a meal or workout updates the dashboard immediately.
  const calorieGoal = profile?.calorie_goal ?? recommendedCalorieGoal(profile);
  const consumed = caloriesConsumed(todaysMeals);
  const burned = todaysLogs.reduce(
    (sum, log) => sum + estimateCaloriesBurned(log, profile),
    0,
  );
  const remaining = calorieGoal != null ? calorieGoal - consumed + burned : null;
  const budget = calorieGoal != null ? calorieGoal + burned : null;

  const macros = macroTotals(todaysMeals);
  const macroGoal = macroTargets(calorieGoal);

  const numberLocale = i18n.language === "es" ? "es-ES" : "en-US";
  const num = (value: number | null) =>
    value != null ? Math.round(value).toLocaleString(numberLocale) : "—";

  // Per-slot summary for the meals section (only slots with items)
  const slotSummaries = MEAL_SLOTS.map((slot) => {
    const items = todaysMeals
      .filter((m) => m.meal_type === slot)
      .flatMap((m) => m.meal_items);
    const names = items.slice(0, 2).map((i) => i.name).join(", ");
    return {
      slot,
      count: items.length,
      kcal: items.reduce((sum, i) => sum + i.calories, 0),
      names: items.length > 2 ? `${names} +${items.length - 2}` : names,
    };
  }).filter((s) => s.count > 0);

  // Week block. daysPerWeek drives the streak rule; without a profile plan,
  // treat one session a week as the bar.
  const daysPerWeek = profile?.days_per_week ?? 1;
  const streak = weeklyStreak(logs, daysPerWeek);
  const weekStart = mondayOf(toDateKey());
  const weekEnd = addDays(weekStart, 6);
  const weekWorkouts = new Set(
    logs.filter((l) => l.date >= weekStart && l.date <= weekEnd).map((l) => l.date),
  ).size;
  const dots = weekDayDots(logs, daysPerWeek, profile?.available_days ?? null);
  // Monday-first index of today
  const todayIndex = (new Date().getDay() + 6) % 7;

  const loading = meals.loading || progress.loading || routinesData.loading;
  const error = meals.error || progress.error || routinesData.error;
  const refreshing = meals.refreshing || progress.refreshing || routinesData.refreshing;
  const hasData = meals.meals.length > 0 || progress.logs.length > 0 || routines.length > 0;
  const ready = !((loading || error) && !hasData);

  const mealsRefresh = meals.refresh;
  const progressRefresh = progress.refresh;
  const routinesRefresh = routinesData.refresh;

  // Pull-to-refresh: forced, and awaited so the spinner tracks the real fetch.
  const refreshAll = React.useCallback(
    () => Promise.all([mealsRefresh(), progressRefresh(), routinesRefresh()]),
    [mealsRefresh, progressRefresh, routinesRefresh],
  );
  const pull = usePullToRefresh(refreshAll, refreshing);

  // Tabs stay mounted, so coming back paints from cache at once. Refresh in the
  // background only what has gone stale, so the dashboard still reflects changes
  // made elsewhere (e.g. by the coach) without a request on every switch.
  useRefreshOnFocus(HOME_QUERIES);

  const displayName =
    (user?.user_metadata?.display_name as string | undefined) ??
    user?.email?.split("@")[0] ??
    "—";

  const openCalorieGoal = () =>
    router.push({
      pathname: "/(tabs)/profile",
      params: { highlight: "calorie-goal", ts: String(Date.now()) },
    });

  const addFood = (slot = suggestedSlot()) =>
    pushInTab("/(tabs)/meals", () =>
      router.push({
        pathname: "/(tabs)/meals/create",
        params: { mealType: slot, date: toDateKey() },
      }),
    );

  // ---- The cobalt field: the one thing to do next -------------------------
  const upNext = pickUpNext(assignedRoutines, myRoutines);
  const trainedToday = todaysLogs.length > 0;

  let hero: {
    label: string | null;
    title: string;
    sub: string | null;
    cta: string;
    onCta: () => void;
    coach: boolean;
  };
  if (trainedToday) {
    const log = todaysLogs[0];
    hero = {
      label: t("home.sessionDone"),
      title: t("home.doneTitle"),
      sub:
        log.duration_minutes != null
          ? t("home.doneHint", { name: log.routine_name, minutes: log.duration_minutes })
          : t("home.doneHintNoTime", { name: log.routine_name }),
      cta: t("quick.logMeal"),
      onCta: () => addFood(),
      coach: false,
    };
  } else if (upNext != null) {
    const r = upNext.routine;
    const day = dayLabel(r.day_of_week, t);
    const label =
      upNext.daysAway === 0
        ? t("home.sessionToday")
        : upNext.daysAway === 1
          ? t("home.sessionTomorrow")
          : upNext.daysAway == null
            ? t("home.sessionAnytime")
            : t("home.sessionOn", {
                day: day != null && i18n.language === "es" ? day.toLowerCase() : day,
              });
    const parts: string[] = [];
    if (r.routine_exercises.length > 0) {
      parts.push(t("coach.exercisesCount", { count: r.routine_exercises.length }));
      parts.push(t("home.setsCount", { count: totalSets(r) }));
    }
    const minutes = estimateMinutes(r);
    if (minutes != null) parts.push(t("home.minutesApprox", { count: minutes }));
    hero = {
      label,
      title: r.name,
      sub: parts.length > 0 ? parts.join(", ") : (r.description ?? null),
      cta:
        upNext.daysAway === 0 || upNext.daysAway == null
          ? t("home.startWorkout")
          : t("home.viewRoutine"),
      onCta: () =>
        pushInTab("/(tabs)/routines", () => router.push(`/(tabs)/routines/${r.id}`)),
      coach: r.source === "coach" || r.assigned_by != null,
    };
  } else {
    hero = {
      label: null,
      title: t("home.noRoutinesTitle"),
      sub: t("home.noRoutinesHint"),
      cta: t("home.createRoutine"),
      onCta: () =>
        pushInTab("/(tabs)/routines", () => router.push("/(tabs)/routines/create")),
      coach: false,
    };
  }

  const plateSegments = plateSegmentsFor(macros, consumed, colors);
  const macroCols = macroColumns(macros, macroGoal, colors, t);

  return (
    <Screen
      refreshing={pull.refreshing}
      onRefresh={pull.onRefresh}
      contentContainerClassName="px-0 py-0 pb-28 gap-0"
    >
      <Field underStatusBar={false}>
        <Text className="mt-4 text-base font-semibold text-on-field-dim">
          {t("home.hey", { name: displayName })}
        </Text>

        {ready && (
          <AnimatedView entering={enterFade()} className="mt-5">
            {hero.label != null && (
              <View className="flex-row items-center gap-2">
                <Text className="text-sm font-bold text-on-field-dim">{hero.label}</Text>
                {hero.coach && (
                  <View
                    className="flex-row items-center gap-1 rounded-full px-2 py-0.5"
                    style={{ backgroundColor: "rgba(255,255,255,0.2)" }}
                  >
                    <Icon name="award" size={12} color={colors.onAccent} />
                    <Text className="text-xs font-bold text-on-accent">{t("coach.badge")}</Text>
                  </View>
                )}
              </View>
            )}
            <DisplayText
              size={34}
              className="mt-1.5 text-on-accent"
              numberOfLines={3}
              style={{ maxWidth: "88%" }}
            >
              {hero.title}
            </DisplayText>
            {hero.sub != null && (
              <Text className="mt-2.5 text-base text-on-field-dim" style={{ maxWidth: "80%" }}>
                {hero.sub}
              </Text>
            )}
            <View className="mt-6 flex-row">
              <Button variant="inverse" onPress={hero.onCta}>
                {hero.cta}
              </Button>
            </View>
          </AnimatedView>
        )}
      </Field>

      {!ready ? (
        loading ? (
          <LoadingBlock />
        ) : (
          <ErrorState onRetry={refreshAll} />
        )
      ) : (
        <AnimatedView entering={enterFade()}>
          {/* Energy — what's left, and what today's calories were spent on.
              Tapping opens the profile's calorie-goal section. */}
          <Pressable
            onPress={openCalorieGoal}
            accessibilityRole="button"
            className="px-5 pt-8"
          >
            <View className="flex-row items-center justify-between">
              <Text className="text-sm font-bold text-content-secondary">
                {t("home.energyToday")}
              </Text>
              {remaining != null && (
                <View
                  className="rounded-full px-2.5 py-1"
                  style={{
                    backgroundColor: remaining < 0 ? colors.errorSoft : colors.successSoft,
                  }}
                >
                  <Text
                    className="text-xs font-bold"
                    style={{ color: remaining < 0 ? colors.error : colors.success }}
                  >
                    {remaining < 0 ? t("home.overBudget") : t("home.onTrack")}
                  </Text>
                </View>
              )}
            </View>

            <View className="mt-2 flex-row items-baseline gap-2">
              <DisplayText size={56} weight="bold" tabular numberOfLines={1} adjustsFontSizeToFit>
                {num(remaining != null ? Math.abs(remaining) : null)}
              </DisplayText>
              <Text className="text-base font-medium text-content-secondary">
                {remaining != null && remaining < 0 ? t("home.kcalOver") : t("home.kcalLeft")}
              </Text>
            </View>

            {calorieGoal != null ? (
              <Text className="mt-1 text-sm text-content-tertiary">
                {t("home.consumedOfGoal", { eaten: num(consumed), goal: num(calorieGoal) })}
                {burned > 0 ? `. ${t("home.burnedExtra", { burned: num(burned) })}` : ""}
              </Text>
            ) : (
              <Text className="mt-1 text-sm font-semibold text-brand-primary-dark">
                {t("home.setCalorieGoalHint")}
              </Text>
            )}

            <View className="mt-4">
              <PlateBar segments={plateSegments} total={budget ?? 0} />
            </View>

            <View className="mt-4">
              <MacroColumns items={macroCols} />
            </View>
          </Pressable>

          <View className="mx-5 mt-8 h-px bg-border" />

          {/* This week — rank stripes for the streak, then the seven days */}
          <View className="px-5 pt-7">
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center gap-3">
                <ChevronStack
                  count={streak}
                  width={26}
                  color={colors.brandPrimaryDark}
                  dimColor={colors.surfaceElevated}
                />
                <View>
                  <Text className="text-base font-bold text-content-primary">
                    {streak > 0 ? t("home.streakWeeks", { count: streak }) : t("home.noStreak")}
                  </Text>
                  <Text className="text-sm text-content-tertiary">{t("home.thisWeek")}</Text>
                </View>
              </View>
              <Pressable
                onPress={() => router.push("/(tabs)/progress")}
                accessibilityRole="button"
                hitSlop={8}
              >
                <Text className="text-sm font-bold text-brand-primary-dark">
                  {t("home.sessionsOfPlan", { done: weekWorkouts, plan: daysPerWeek })}
                </Text>
              </Pressable>
            </View>
            <View className="mt-5">
              <WeekStrip dots={dots} todayIndex={todayIndex} />
            </View>
          </View>

          <View className="mx-5 mt-8 h-px bg-border" />

          {/* Today's meals — flush rows, one per slot that has food */}
          <View className="px-5 pt-7">
            <SectionHeader
              title={t("home.todaysNutrition")}
              actionLabel={t("common.seeAll")}
              onAction={() => router.push("/(tabs)/meals")}
            />
            <View className="mt-2">
              {slotSummaries.map((summary, index) => (
                <Pressable
                  key={summary.slot}
                  onPress={() => router.push("/(tabs)/meals")}
                  accessibilityRole="button"
                  className="flex-row items-center gap-3 py-3.5"
                  style={index > 0 ? { borderTopWidth: 1, borderTopColor: colors.border } : undefined}
                >
                  <View className="flex-1 gap-0.5">
                    <Text className="text-base font-bold capitalize text-content-primary">
                      {t(`meals.${summary.slot}`, { defaultValue: summary.slot })}
                    </Text>
                    <Text className="text-sm text-content-tertiary" numberOfLines={1}>
                      {summary.names}
                    </Text>
                  </View>
                  <View className="flex-row items-baseline gap-1">
                    <DisplayText size={19} tabular>
                      {num(summary.kcal)}
                    </DisplayText>
                    <Text className="text-xs text-content-tertiary">{t("home.kcal")}</Text>
                  </View>
                </Pressable>
              ))}

              {/* Always-present quick log for the slot that fits the time of day */}
              <Pressable
                onPress={() => addFood()}
                accessibilityRole="button"
                className="flex-row items-center gap-3 py-3.5"
                style={
                  slotSummaries.length > 0
                    ? { borderTopWidth: 1, borderTopColor: colors.border }
                    : undefined
                }
              >
                <View
                  className="h-10 w-10 items-center justify-center rounded-full"
                  style={{ backgroundColor: colors.brandPrimarySoft }}
                >
                  <Icon name="camera" size={18} color={colors.brandPrimaryDark} />
                </View>
                <Text className="flex-1 text-base font-bold text-brand-primary-dark">
                  {t("meals.addToSlot", { slot: t(`meals.${suggestedSlot()}`) })}
                </Text>
              </Pressable>
            </View>
          </View>

          <View className="mx-5 mt-6 h-px bg-border" />

          {/* Recent workouts */}
          <View className="px-5 pt-7">
            <SectionHeader
              title={t("home.recentActivity")}
              actionLabel={t("common.seeAll")}
              onAction={() => router.push("/(tabs)/progress")}
            />
            <View className="mt-2">
              {logs.length === 0 ? (
                <Text className="py-3.5 text-base text-content-tertiary">
                  {t("home.noWorkoutsYet")}
                </Text>
              ) : (
                logs.slice(0, 3).map((log, index) => (
                  <View
                    key={log.id}
                    className="flex-row items-center gap-3 py-3.5"
                    style={index > 0 ? { borderTopWidth: 1, borderTopColor: colors.border } : undefined}
                  >
                    <View className="flex-1 gap-0.5">
                      <Text className="text-base font-bold text-content-primary" numberOfLines={1}>
                        {log.routine_name}
                      </Text>
                      <Text className="text-sm text-content-tertiary">
                        {formatDayLabel(log.date, i18n.language, t)}
                      </Text>
                    </View>
                    {log.duration_minutes != null && (
                      <View className="flex-row items-baseline gap-1">
                        <DisplayText size={19} tabular>
                          {log.duration_minutes}
                        </DisplayText>
                        <Text className="text-xs text-content-tertiary">min</Text>
                      </View>
                    )}
                  </View>
                ))
              )}
            </View>
          </View>

          <View className="px-5 pt-8">
            <AIPlanCard />
          </View>
        </AnimatedView>
      )}
    </Screen>
  );
}
