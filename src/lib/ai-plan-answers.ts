import AsyncStorage from "@react-native-async-storage/async-storage";

import {
  MEALS_PER_DAY,
  PLAN_DIETS,
  type PlanDiet,
} from "@/src/utils/nutrition-plan-draft";

// The AI plan builder remembers what you told it, so making another plan next
// month starts from your answers instead of a blank form. A per-device
// convenience: nothing here is synced, and losing it costs a few taps.

export type PlanAnswers = {
  mealsPerDay: number;
  diet: PlanDiet;
  avoid: string;
  preferences: string;
  dayCycling: boolean;
};

const keyFor = (userId: string) => `zyron-ai-plan-answers-v1-${userId}`;

const MAX_TEXT = 300;

export async function loadPlanAnswers(userId: string): Promise<PlanAnswers | null> {
  try {
    const raw = await AsyncStorage.getItem(keyFor(userId));
    if (raw == null) return null;
    const a = JSON.parse(raw) as Partial<PlanAnswers> | null;
    if (typeof a !== "object" || a === null) return null;
    // Stored data is untrusted too (an older build, a hand edit): check each field.
    return {
      mealsPerDay: (MEALS_PER_DAY as readonly number[]).includes(a.mealsPerDay as number)
        ? (a.mealsPerDay as number)
        : 4,
      diet: PLAN_DIETS.includes(a.diet as PlanDiet) ? (a.diet as PlanDiet) : "any",
      avoid: typeof a.avoid === "string" ? a.avoid.slice(0, MAX_TEXT) : "",
      preferences: typeof a.preferences === "string" ? a.preferences.slice(0, MAX_TEXT) : "",
      dayCycling: a.dayCycling === true,
    };
  } catch {
    return null;
  }
}

export async function savePlanAnswers(userId: string, answers: PlanAnswers): Promise<void> {
  try {
    await AsyncStorage.setItem(keyFor(userId), JSON.stringify(answers));
  } catch {
    // Non-fatal: the form just starts blank next time.
  }
}
