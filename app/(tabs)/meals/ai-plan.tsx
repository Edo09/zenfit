import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { BOTTOM_CLEARANCE } from "@/src/components/main-nav";
import { NutritionPlanView } from "@/src/components/nutrition/nutrition-plan-view";
import { AiChip } from "@/src/components/nutrition/plan-source-chip";
import {
  Button,
  CapsLabel,
  Chip,
  DisplayText,
  Input,
  LoadingBlock,
  Screen,
  SegmentedControl,
  Spinner,
  useToast,
} from "@/src/components/ui";
import { Icon } from "@/src/components/ui/icon";
import { useAuth } from "@/src/hooks/use-auth";
import { savePlanErrorKind, useSaveMyNutritionPlan } from "@/src/hooks/use-my-nutrition-plan";
import { useProfile } from "@/src/hooks/use-profile";
import { loadPlanAnswers, savePlanAnswers } from "@/src/lib/ai-plan-answers";
import { useIsOnline } from "@/src/lib/online";
import {
  generateNutritionPlan,
  planProfileReady,
  targetsFor,
  type NutritionPlanForm,
} from "@/src/services/ai-nutrition-plan";
import { useColors } from "@/src/theme/colors";
import { Text, View } from "@/src/tw";
import type { ProfileGoal } from "@/src/types/database";
import { toDateKey } from "@/src/utils/dates";
import { formatRange, type ResolvedDay } from "@/src/utils/nutrition-plan";
import {
  draftToPlan,
  MEALS_PER_DAY,
  PLAN_DIETS,
  type PlanDiet,
  type PlanDraft,
} from "@/src/utils/nutrition-plan-draft";

type Step = "form" | "generating" | "preview";

const DIET_LABEL: Record<PlanDiet, string> = {
  any: "aiNutrition.dietAny",
  vegetarian: "aiNutrition.dietVegetarian",
  vegan: "aiNutrition.dietVegan",
  pescatarian: "aiNutrition.dietPescatarian",
};

const GOAL_LABEL: Record<ProfileGoal, string> = {
  lose_weight: "aiNutrition.goalLose",
  maintain: "aiNutrition.goalMaintain",
  gain_muscle: "aiNutrition.goalGain",
};

const WAIT_HINTS = [
  "aiNutrition.generatingA",
  "aiNutrition.generatingB",
  "aiNutrition.generatingC",
] as const;

/**
 * The AI plan builder: a few questions, the model drafts the meals, you read
 * the whole plan, and only then does it become yours. Calories and macros are
 * worked out by the app (see utils/nutrition-targets); the model only chooses
 * the foods, and nothing it says is saved until you confirm.
 */
export default function AiPlanScreen() {
  const { t, i18n } = useTranslation();
  const colors = useColors();
  const toast = useToast();
  const insets = useSafeAreaInsets();
  const online = useIsOnline();
  const { user } = useAuth();
  const userId = user?.id;
  const { profile, loading: profileLoading } = useProfile(userId);
  const save = useSaveMyNutritionPlan();

  const [step, setStep] = useState<Step>("form");
  const [goalPick, setGoalPick] = useState<ProfileGoal | null>(null);
  const [mealsPerDay, setMealsPerDay] = useState<number>(4);
  const [diet, setDiet] = useState<PlanDiet>("any");
  const [avoid, setAvoid] = useState("");
  const [preferences, setPreferences] = useState("");
  const [dayCycling, setDayCycling] = useState(false);
  const [draft, setDraft] = useState<PlanDraft | null>(null);
  const [previewDay, setPreviewDay] = useState<ResolvedDay>("training");
  const [failed, setFailed] = useState(false);
  const [hint, setHint] = useState(0);

  // Bumped to abandon a generation in flight (cancel, or leaving the screen),
  // so a late answer can't pull the screen back to a plan nobody asked for.
  const run = useRef(0);
  useEffect(
    () => () => {
      run.current += 1;
    },
    [],
  );

  // Start from what they answered last time.
  useEffect(() => {
    if (userId == null) return;
    let cancelled = false;
    void loadPlanAnswers(userId).then((a) => {
      if (cancelled || a == null) return;
      setMealsPerDay(a.mealsPerDay);
      setDiet(a.diet);
      setAvoid(a.avoid);
      setPreferences(a.preferences);
      setDayCycling(a.dayCycling);
    });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  // Keep the wait interesting: the line under the title changes every few seconds.
  useEffect(() => {
    if (step !== "generating") return;
    const id = setInterval(() => setHint((h) => (h + 1) % WAIT_HINTS.length), 3500);
    return () => clearInterval(id);
  }, [step]);

  const ready = planProfileReady(profile) ? profile : null;
  const minor = profile?.age != null && profile.age < 18;
  const picked = goalPick ?? profile?.goal ?? "maintain";
  // Under 18 a plan never asks for a deficit.
  const goal: ProfileGoal = minor && picked === "lose_weight" ? "maintain" : picked;
  const goals: ProfileGoal[] = minor
    ? ["maintain", "gain_muscle"]
    : ["lose_weight", "maintain", "gain_muscle"];

  const targets = useMemo(
    () => (ready != null ? targetsFor(ready, { goal, dayCycling }) : null),
    // `ready` is derived from `profile`; depend on the inputs that matter.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [profile, goal, dayCycling],
  );

  const previewPlan = useMemo(
    () =>
      draft != null && userId != null
        ? draftToPlan(draft, { userId, startDate: toDateKey(), now: new Date().toISOString() })
        : null,
    [draft, userId],
  );

  const generate = async () => {
    if (ready == null || userId == null) return;
    const id = ++run.current;
    const form: NutritionPlanForm = { goal, mealsPerDay, diet, avoid, preferences, dayCycling };
    setFailed(false);
    setHint(0);
    setStep("generating");
    void savePlanAnswers(userId, { mealsPerDay, diet, avoid, preferences, dayCycling });
    try {
      const result = await generateNutritionPlan(ready, form, i18n.language);
      if (id !== run.current) return;
      setDraft(result);
      setPreviewDay("training");
      setStep("preview");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } catch {
      if (id !== run.current) return;
      setFailed(true);
      setStep("form");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
    }
  };

  const cancel = () => {
    run.current += 1;
    setStep("form");
  };

  const onSave = async () => {
    if (draft == null) return;
    try {
      await save.mutateAsync(draft);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      toast.show({ type: "success", message: t("aiNutrition.saved") });
      router.back();
    } catch (e) {
      const kind = savePlanErrorKind(e);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      toast.show({
        type: kind === "coach_plan_active" ? "info" : "error",
        message: t(
          kind === "coach_plan_active"
            ? "aiNutrition.coachPlanActive"
            : kind === "unavailable"
              ? "aiNutrition.notAvailable"
              : kind === "offline"
                ? "common.requiresInternet"
                : "aiNutrition.saveFailed",
        ),
      });
      // The coach's plan is what counts: nothing left to do here.
      if (kind === "coach_plan_active") router.back();
    }
  };

  const footerStyle = { paddingBottom: BOTTOM_CLEARANCE + insets.bottom };

  /* ---------------------------------------------------------- generating */
  if (step === "generating") {
    return (
      <View className="flex-1 items-center justify-center gap-6 bg-brand-dark px-8">
        <View
          className="h-16 w-16 items-center justify-center rounded-3xl"
          style={{ backgroundColor: colors.brandAccentSoft }}
        >
          <Icon name="sparkles" size={28} color={colors.brandAccent} />
        </View>
        <View className="items-center gap-2">
          <DisplayText size={22} className="text-center">
            {t("aiNutrition.generating")}
          </DisplayText>
          <Text className="text-center text-base text-content-secondary">
            {t(WAIT_HINTS[hint])}
          </Text>
        </View>
        <Spinner size="large" color={colors.brandAccent} />
        <Button variant="ghost" onPress={cancel}>
          {t("common.cancel")}
        </Button>
      </View>
    );
  }

  /* ------------------------------------------------------------- preview */
  if (step === "preview" && previewPlan != null) {
    return (
      <Screen
        contentContainerClassName="pb-8"
        footer={
          <View
            className="gap-2 border-t border-border bg-brand-dark px-5 pt-3"
            style={footerStyle}
          >
            <Button
              size="lg"
              icon="check"
              onPress={onSave}
              loading={save.isPending}
              disabled={!online}
            >
              {t("aiNutrition.save")}
            </Button>
            <View className="flex-row gap-2">
              <Button
                variant="secondary"
                size="sm"
                containerClassName="flex-1"
                className="w-full px-3"
                onPress={() => setStep("form")}
                disabled={save.isPending}
              >
                {t("aiNutrition.editAnswers")}
              </Button>
              <Button
                variant="ai"
                size="sm"
                containerClassName="flex-1"
                className="w-full px-3"
                onPress={generate}
                disabled={save.isPending || !online}
              >
                {t("aiNutrition.regenerate")}
              </Button>
            </View>
          </View>
        }
      >
        <View className="flex-row items-start gap-3 rounded-2xl bg-brand-accent-soft p-3.5">
          <Icon name="sparkles" size={18} color={colors.brandAccent} />
          <View className="flex-1 gap-0.5">
            <Text className="text-sm font-bold text-brand-accent">
              {t("aiNutrition.draftTitle")}
            </Text>
            <Text className="text-sm text-content-secondary">{t("aiNutrition.draftHint")}</Text>
          </View>
        </View>

        <NutritionPlanView
          plan={previewPlan}
          day={previewDay}
          autoDay="training"
          overridden={false}
          onSelectDay={(d) => setPreviewDay(d ?? "training")}
          dayHint={t("aiNutrition.previewDayHint")}
        />
      </Screen>
    );
  }

  /* ---------------------------------------------------------------- form */
  const canGenerate = ready != null && online;

  return (
    <Screen
      keyboard
      contentContainerClassName="pb-8"
      footer={
        <View
          className="gap-2 border-t border-border bg-brand-dark px-5 pt-3"
          style={footerStyle}
        >
          {!online && (
            <Text className="text-center text-xs text-content-tertiary">
              {t("common.requiresInternet")}
            </Text>
          )}
          <Button
            variant="ai"
            size="lg"
            icon="sparkles"
            onPress={generate}
            disabled={!canGenerate}
          >
            {t("aiNutrition.generate")}
          </Button>
        </View>
      }
    >
      <View className="gap-2">
        <AiChip />
        <DisplayText size={26}>{t("aiNutrition.formTitle")}</DisplayText>
        <Text className="text-base text-content-secondary">{t("aiNutrition.formIntro")}</Text>
      </View>

      {failed && (
        <View className="flex-row items-start gap-3 rounded-2xl bg-error-soft p-3.5">
          <Icon name="alert-circle" size={18} color={colors.error} />
          <Text className="flex-1 text-sm text-content-primary">
            {t("aiNutrition.generateFailed")}
          </Text>
        </View>
      )}

      {ready == null ? (
        profileLoading ? (
          <LoadingBlock />
        ) : (
          <View className="gap-3 rounded-2xl bg-warning-soft p-4">
            <Text className="text-base text-content-primary">
              {t("aiNutrition.profileIncomplete")}
            </Text>
            <Button variant="secondary" onPress={() => router.push("/(tabs)/profile")}>
              {t("aiNutrition.completeProfile")}
            </Button>
          </View>
        )
      ) : (
        <>
          <View className="gap-2">
            <CapsLabel size={10}>{t("aiNutrition.goalLabel")}</CapsLabel>
            <SegmentedControl
              segments={goals.map((g) => ({ key: g, label: t(GOAL_LABEL[g]) }))}
              value={goal}
              onChange={(k) => setGoalPick(k as ProfileGoal)}
            />
            {minor && (
              <Text className="text-xs text-content-tertiary">{t("aiNutrition.minorNote")}</Text>
            )}
          </View>

          {targets != null && (
            <View className="gap-1 border-t border-border pt-4">
              <Text className="text-sm font-bold text-content-secondary">
                {t("aiNutrition.targetTitle")}
              </Text>
              {targets.rows.map((row) => {
                const range = formatRange(row.kcal_min, row.kcal_max) ?? "";
                const key =
                  row.day_type === "training"
                    ? "aiNutrition.targetTraining"
                    : row.day_type === "rest"
                      ? "aiNutrition.targetRest"
                      : "aiNutrition.targetFlat";
                return (
                  <DisplayText key={row.day_type} size={19} tabular numberOfLines={1}>
                    {t(key, { range })}
                  </DisplayText>
                );
              })}
              <Text className="pt-1 text-xs text-content-tertiary">
                {t("aiNutrition.targetHint")}
              </Text>
            </View>
          )}

          <View className="gap-2">
            <CapsLabel size={10}>{t("aiNutrition.mealsLabel")}</CapsLabel>
            <SegmentedControl
              segments={MEALS_PER_DAY.map((n) => ({ key: String(n), label: String(n) }))}
              value={String(mealsPerDay)}
              onChange={(k) => setMealsPerDay(Number(k))}
            />
          </View>

          <View className="gap-2">
            <CapsLabel size={10}>{t("aiNutrition.dietLabel")}</CapsLabel>
            <View className="flex-row flex-wrap gap-2">
              {PLAN_DIETS.map((d) => (
                <Chip
                  key={d}
                  label={t(DIET_LABEL[d])}
                  selected={diet === d}
                  onPress={() => setDiet(d)}
                />
              ))}
            </View>
          </View>

          <Input
            label={t("aiNutrition.avoidLabel")}
            placeholder={t("aiNutrition.avoidPlaceholder")}
            value={avoid}
            onChangeText={setAvoid}
            maxLength={300}
            returnKeyType="done"
          />

          <Input
            label={t("aiNutrition.prefsLabel")}
            placeholder={t("aiNutrition.prefsPlaceholder")}
            value={preferences}
            onChangeText={setPreferences}
            maxLength={300}
            returnKeyType="done"
          />

          <View className="gap-2">
            <CapsLabel size={10}>{t("aiNutrition.cyclingLabel")}</CapsLabel>
            <SegmentedControl
              segments={[
                { key: "flat", label: t("aiNutrition.cyclingFlat") },
                { key: "training", label: t("aiNutrition.cyclingByTraining") },
              ]}
              value={dayCycling ? "training" : "flat"}
              onChange={(k) => setDayCycling(k === "training")}
            />
            <Text className="text-xs text-content-tertiary">{t("aiNutrition.cyclingHint")}</Text>
          </View>

          <Text className="text-xs leading-5 text-content-tertiary">
            {t("aiNutrition.disclaimer")}
          </Text>
        </>
      )}
    </Screen>
  );
}
