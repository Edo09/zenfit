import React from "react";
import { useTranslation } from "react-i18next";

import {
  DisplayText,
  PlateBar,
  ProgressBar,
  Section,
  SegmentedControl,
} from "@/src/components/ui";
import { Icon } from "@/src/components/ui/icon";
import { PlanSourceChip } from "@/src/components/nutrition/plan-source-chip";
import { PressableScale } from "@/src/lib/motion";
import { useColors } from "@/src/theme/colors";
import { Text, View } from "@/src/tw";
import type {
  NutritionPlanMeal,
  NutritionPlanOption,
  NutritionPlanTarget,
  NutritionPlanWithDetails,
} from "@/src/types/database";
import { capitalize } from "@/src/utils/text";
import {
  appliesOn,
  formatRange,
  planWeek,
  targetFor,
  visibleItems,
  visibleMeals,
  type ResolvedDay,
} from "@/src/utils/nutrition-plan";

type Props = {
  plan: NutritionPlanWithDetails;
  day: ResolvedDay;
  autoDay: ResolvedDay;
  overridden: boolean;
  onSelectDay: (day: ResolvedDay | null) => void;
  /** Log an option to the diary. Left out for a preview, which has nothing to log against. */
  onRegister?: (meal: NutritionPlanMeal, option: NutritionPlanOption) => void;
  /** The small line under the day toggle; defaults to where the day came from. */
  dayHint?: string;
};

/** Midpoint of a coach range (either bound may be missing). */
function mid(a: number | null, b: number | null): number | null {
  if (a != null && b != null) return (a + b) / 2;
  return a ?? b;
}

/**
 * Read-only render of the coach's protocol, laid out like the diary: a heavy
 * rule opens each meal, food rows are flush, and nothing is boxed. Two filters
 * run at once: applies_to hides whole slots, and each food's own day_type hides
 * individual lines, which together are what "carb cycling" means in the
 * client's hands.
 */
export function NutritionPlanView({
  plan,
  day,
  autoDay,
  overridden,
  onSelectDay,
  onRegister,
  dayHint,
}: Props) {
  const { t } = useTranslation();

  const target = targetFor(plan, day);
  const meals = visibleMeals(plan, day);
  const week = planWeek(plan.start_date, plan.duration_weeks);

  return (
    <View>
      {/* Plan header: name, what it is for, who assigned it, where you are in it */}
      <View className="gap-2 pb-5">
        <DisplayText size={24} numberOfLines={3}>
          {plan.name}
        </DisplayText>
        {plan.focus != null && (
          <Text className="text-base text-content-secondary">{plan.focus}</Text>
        )}
        <View className="flex-row items-center gap-3 pt-1">
          <PlanSourceChip source={plan.source} />
          {week != null && (
            <Text className="text-sm font-semibold text-content-tertiary">
              {t("program.weekOfTotal", { n: week.current, total: week.total })}
            </Text>
          )}
        </View>
        {week != null && <ProgressBar value={week.current / week.total} height={6} />}
      </View>

      {/* Day-type control. Only shown when the plan actually cycles — otherwise
          there is only one kind of day and the toggle would be a lie. */}
      {plan.day_cycling && (
        <View className="gap-1.5 pb-6">
          <SegmentedControl
            segments={[
              { key: "training", label: t("nutritionPlan.trainingDay") },
              { key: "rest", label: t("nutritionPlan.restDay") },
            ]}
            value={day}
            // Picking the day the training calendar already implies clears the
            // override, so the screen goes back to following the plan.
            onChange={(k) => onSelectDay(k === autoDay ? null : (k as ResolvedDay))}
          />
          <Text className="text-xs text-content-tertiary">
            {dayHint ??
              (overridden
                ? t("nutritionPlan.overridden")
                : plan.source === "ai"
                  ? t("aiNutrition.autoFromYourRoutines")
                  : t("nutritionPlan.autoFromRoutines"))}
          </Text>
        </View>
      )}

      {target != null && <TargetBlock target={target} />}

      <View className="mt-8 gap-8">
        {meals.map((meal) => (
          <MealBlock
            key={meal.id}
            meal={meal}
            day={day}
            cycling={plan.day_cycling}
            onRegister={onRegister != null ? (option) => onRegister(meal, option) : undefined}
          />
        ))}
      </View>

      {plan.notes != null && (
        <Section className="mt-8">
          <DisplayText size={17}>
            {plan.source === "ai" ? t("aiNutrition.planNotes") : t("nutritionPlan.coachNotes")}
          </DisplayText>
          <Text className="text-base leading-6 text-content-secondary">{plan.notes}</Text>
        </Section>
      )}
    </View>
  );
}

/**
 * Today's macro target, the only numbers the coach wrote: the calorie range
 * big, then one bar showing how the day is split between protein, carbs and
 * fat (from the middle of each range, in kcal), then the ranges themselves.
 * Same shape as the diary's summary, so the plan reads as "the day you are
 * aiming for" next to "the day you have had".
 */
function TargetBlock({ target }: { target: NutritionPlanTarget }) {
  const { t } = useTranslation();
  const colors = useColors();

  const kcal = formatRange(target.kcal_min, target.kcal_max);
  const protein = formatRange(target.protein_min_g, target.protein_max_g);
  const carbs = formatRange(target.carbs_min_g, target.carbs_max_g);
  const fat = formatRange(target.fat_min_g, target.fat_max_g);
  if (kcal == null && protein == null && carbs == null && fat == null) return null;

  const p = mid(target.protein_min_g, target.protein_max_g);
  const c = mid(target.carbs_min_g, target.carbs_max_g);
  const f = mid(target.fat_min_g, target.fat_max_g);
  const split =
    p != null && c != null && f != null
      ? [
          { value: p * 4, color: colors.macroProtein },
          { value: c * 4, color: colors.macroCarbs },
          { value: f * 9, color: colors.macroFat },
        ]
      : null;
  const splitTotal = split?.reduce((sum, s) => sum + s.value, 0) ?? 0;

  const columns = [
    { key: "protein", label: t("meals.proteinName"), range: protein, color: colors.macroProtein },
    { key: "carbs", label: t("meals.carbsName"), range: carbs, color: colors.macroCarbs },
    { key: "fat", label: t("meals.fatName"), range: fat, color: colors.macroFat },
  ].filter((col) => col.range != null);

  return (
    <View className="gap-1">
      <Text className="text-sm font-bold text-content-secondary">
        {t("nutritionPlan.targetTitle")}
      </Text>
      {kcal != null && (
        <View className="flex-row items-baseline gap-2">
          <DisplayText size={46} tabular numberOfLines={1} adjustsFontSizeToFit>
            {kcal}
          </DisplayText>
          <Text className="text-base font-medium text-content-secondary">
            {t("nutritionPlan.kcal")}
          </Text>
        </View>
      )}
      {split != null && (
        <View className="mt-3">
          <PlateBar segments={split} total={splitTotal} />
        </View>
      )}
      {columns.length > 0 && (
        <View className="mt-4 flex-row gap-3">
          {columns.map((col) => (
            <View key={col.key} className="flex-1 gap-0.5">
              <View className="flex-row items-center gap-1.5">
                <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: col.color }} />
                <Text className="text-sm text-content-secondary" numberOfLines={1}>
                  {col.label}
                </Text>
              </View>
              <View className="flex-row items-baseline gap-1">
                <DisplayText size={18} tabular>
                  {col.range}
                </DisplayText>
                <Text className="text-xs text-content-tertiary">g</Text>
              </View>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

/**
 * One slot of the plan, laid out like a food label: a heavy rule, the slot
 * name with its time, then each rotation option as hairline-separated foods
 * with a quiet "log it" row. The rule's weight marks where one meal ends and
 * the next begins, so there are no boxes.
 */
function MealBlock({
  meal,
  day,
  cycling,
  onRegister,
}: {
  meal: NutritionPlanMeal;
  day: ResolvedDay;
  cycling: boolean;
  onRegister?: (option: NutritionPlanOption) => void;
}) {
  const { t } = useTranslation();
  const colors = useColors();
  const applies = !cycling || appliesOn(meal.applies_to, day);
  const title = capitalize(meal.label ?? t(`meals.${meal.meal_type as "breakfast"}`, meal.meal_type));
  const hairline = { borderTopWidth: 1, borderTopColor: colors.border } as const;

  return (
    <View>
      <View style={{ height: 3, backgroundColor: colors.contentPrimary, borderRadius: 2 }} />

      <View className="flex-row items-start justify-between gap-3 pb-1 pt-3">
        <View className="flex-1 gap-0.5">
          <DisplayText size={21} numberOfLines={2}>
            {title}
          </DisplayText>
          {meal.time_hint != null && (
            <Text className="text-sm text-content-tertiary">{meal.time_hint}</Text>
          )}
        </View>
        {meal.is_optional && (
          <View className="mt-1 rounded-full bg-info-soft px-2.5 py-1">
            <Text className="text-xs font-bold text-info">{t("nutritionPlan.optional")}</Text>
          </View>
        )}
      </View>

      {!applies ? (
        // The slot is gated off today — but its note is the substitution the
        // client still needs, so it surfaces instead of the slot vanishing.
        <View className="mt-3 gap-1 rounded-2xl bg-warning-soft p-3.5">
          <Text className="text-sm font-bold text-warning">
            {t("nutritionPlan.slotHiddenToday")}
          </Text>
          {meal.notes != null && (
            <Text className="text-sm text-content-secondary">{meal.notes}</Text>
          )}
        </View>
      ) : (
        <>
          {meal.nutrition_plan_options.map((option, index) => {
            const foods = cycling
              ? visibleItems(option, day)
              : option.nutrition_plan_option_items;
            if (foods.length === 0) return null;
            return (
              <View key={option.id} className={index > 0 ? "mt-4" : "mt-1"}>
                {option.label != null && (
                  <Text className="pb-1 pt-2 text-sm font-bold text-content-secondary">
                    {option.label}
                  </Text>
                )}
                {foods.map((food) => (
                  <View key={food.id} className="py-2.5" style={hairline}>
                    <Text className="text-base text-content-primary">{food.name}</Text>
                  </View>
                ))}
                {option.notes != null && (
                  <Text className="pb-1 pt-2 text-sm text-content-tertiary">{option.notes}</Text>
                )}
                {/* Straight into the camera estimator: the plan names the food,
                    every number comes from the client's photo. A preview has
                    nothing to log against, so it gets no row. */}
                {onRegister != null && (
                  <PressableScale
                    haptic
                    scaleTo={0.98}
                    onPress={() => onRegister(option)}
                    accessibilityRole="button"
                    accessibilityLabel={t("nutritionPlan.register")}
                    className="flex-row items-center gap-3 py-3"
                    style={hairline}
                  >
                    <View
                      className="h-9 w-9 items-center justify-center rounded-full"
                      style={{ backgroundColor: colors.brandPrimarySoft }}
                    >
                      <Icon name="camera" size={16} color={colors.brandPrimaryDark} />
                    </View>
                    <Text className="text-base font-bold text-brand-primary-dark">
                      {t("nutritionPlan.register")}
                    </Text>
                  </PressableScale>
                )}
              </View>
            );
          })}
          {meal.notes != null && (
            <Text className="pt-2 text-sm text-content-tertiary">{meal.notes}</Text>
          )}
        </>
      )}
    </View>
  );
}
