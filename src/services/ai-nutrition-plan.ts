import { completeJSON } from "@/src/services/llm";
import type { Profile, ProfileGoal } from "@/src/types/database";
import { recommendedCalorieGoal } from "@/src/utils/calories";
import {
  buildPlanPrompt,
  planSlots,
  sanitizeDraft,
  weakSlots,
  type PlanDiet,
  type PlanDraft,
  type PlanLanguage,
} from "@/src/utils/nutrition-plan-draft";
import {
  effectiveGoal,
  planTargets,
  type PlanTargets,
} from "@/src/utils/nutrition-targets";

// Generates a nutrition plan for the signed-in person. The numbers (calories
// and macros) are worked out in code, the model only designs the meals, and
// whatever it returns is filtered before anyone sees it. See the pure parts in
// utils/nutrition-targets and utils/nutrition-plan-draft.

/** What the person picks on the builder screen. */
export type NutritionPlanForm = {
  goal: ProfileGoal;
  mealsPerDay: number;
  diet: PlanDiet;
  /** Free text: foods they avoid, allergies. */
  avoid: string;
  /** Free text: anything else the plan should consider. */
  preferences: string;
  /** Different calories on training days and rest days. */
  dayCycling: boolean;
};

type PlanProfile = Pick<
  Profile,
  | "age"
  | "sex"
  | "height_cm"
  | "weight_kg"
  | "activity_level"
  | "calorie_goal"
  | "goal"
  | "days_per_week"
>;

/** A profile with what the calorie math needs (the same four fields as the
 *  app's own calorie recommendation). */
export type ReadyPlanProfile = PlanProfile & {
  age: number;
  sex: NonNullable<Profile["sex"]>;
  height_cm: number;
  weight_kg: number;
};

export function planProfileReady(profile: PlanProfile | null): profile is ReadyPlanProfile {
  return (
    profile != null &&
    profile.age != null &&
    profile.sex != null &&
    profile.height_cm != null &&
    profile.weight_kg != null
  );
}

/** Free text is capped before it leaves the device. */
const MAX_FREE_TEXT = 300;

/**
 * Calories for an ordinary day. The calorie goal the person set on their
 * profile is the number Home and the diary already measure them against, so it
 * is kept when the plan's goal is the profile's goal; a different goal gets
 * the app's own recommendation for it.
 */
export function baseKcalFor(profile: ReadyPlanProfile, goal: ProfileGoal): number | null {
  if (profile.calorie_goal != null && (profile.goal ?? "maintain") === goal) {
    return profile.calorie_goal;
  }
  return recommendedCalorieGoal({ ...profile, goal: effectiveGoal(profile.age, goal) });
}

/** The target table the plan will carry, or null if the profile can't give one. */
export function targetsFor(
  profile: ReadyPlanProfile,
  form: Pick<NutritionPlanForm, "goal" | "dayCycling">,
): PlanTargets | null {
  const baseKcal = baseKcalFor(profile, form.goal);
  if (baseKcal == null) return null;
  return planTargets({
    baseKcal,
    weightKg: profile.weight_kg,
    age: profile.age,
    sex: profile.sex,
    goal: form.goal,
    dayCycling: form.dayCycling,
  });
}

export function planLanguage(language: string): PlanLanguage {
  return language.startsWith("es") ? "es" : "en";
}

const FALLBACK_NAME: Record<PlanLanguage, Record<ProfileGoal, string>> = {
  es: {
    lose_weight: "Mi plan para perder peso",
    maintain: "Mi plan de mantenimiento",
    gain_muscle: "Mi plan para ganar músculo",
  },
  en: {
    lose_weight: "My weight-loss plan",
    maintain: "My maintenance plan",
    gain_muscle: "My muscle-building plan",
  },
};

/**
 * Ask the model for a plan. The model sometimes hands back a thin one (a meal
 * with a single option) or something that can't be used at all, so a plan that
 * isn't complete gets one more try and the better of the two wins. A network
 * or provider failure on the first try throws straight away and the caller
 * offers "try again"; on the second it just keeps what it already has.
 */
export async function generateNutritionPlan(
  profile: ReadyPlanProfile,
  form: NutritionPlanForm,
  language: string,
): Promise<PlanDraft> {
  const lang = planLanguage(language);
  const targets = targetsFor(profile, form);
  if (targets == null) throw new Error("Profile is missing what a plan needs");

  const avoid = form.avoid.trim().slice(0, MAX_FREE_TEXT);
  const slots = planSlots(form.mealsPerDay, lang);
  const { system, user } = buildPlanPrompt({
    language: lang,
    age: profile.age,
    sex: profile.sex,
    heightCm: profile.height_cm,
    weightKg: profile.weight_kg,
    activity: profile.activity_level,
    trainingDays: profile.days_per_week,
    goal: effectiveGoal(profile.age, form.goal),
    diet: form.diet,
    avoid,
    preferences: form.preferences.trim().slice(0, MAX_FREE_TEXT),
    dayCycling: form.dayCycling,
    mids: targets.mids,
    slots,
  });

  const ctx = {
    dayCycling: form.dayCycling,
    targets: targets.rows,
    slots,
    language: lang,
    avoid,
    fallbackName: FALLBACK_NAME[lang][effectiveGoal(profile.age, form.goal)],
  };

  let best: PlanDraft | null = null;
  let bestWeak = Infinity;
  let lastError: unknown = new Error("AI returned no usable plan");
  for (let attempt = 0; attempt < 2; attempt++) {
    let raw: unknown;
    try {
      raw = await completeJSON(system, user);
    } catch (e) {
      if (best != null) break;
      throw e;
    }
    try {
      const candidate = sanitizeDraft(raw, ctx);
      const weak = weakSlots(candidate);
      if (weak < bestWeak) {
        best = candidate;
        bestWeak = weak;
      }
      if (bestWeak === 0) break;
    } catch (e) {
      lastError = e;
    }
  }
  if (best != null) return best;
  throw lastError;
}
