import type { DayType, Profile, ProfileGoal } from "@/src/types/database";

// Daily energy and macro targets for a self-made nutrition plan.
//
// These are worked out here, in code, and handed to the AI as fixed numbers.
// Models are poor at arithmetic and will happily invent an unsafe calorie
// figure, so the AI only designs the meals; it never decides how much a person
// should eat. The same numbers become the plan's target table, which is what
// the diary is compared against.
//
// Kept free of app imports (types only) so it can be exercised in plain Node.

/** One row of targets, shaped like nutrition_plan_targets minus the ids. */
export type PlanTargetRow = {
  day_type: DayType;
  kcal_min: number;
  kcal_max: number;
  protein_min_g: number;
  protein_max_g: number;
  carbs_min_g: number;
  carbs_max_g: number;
  fat_min_g: number;
  fat_max_g: number;
};

/** The middle of a row: the single figure the AI builds the day around. */
export type PlanTargetMid = {
  day_type: DayType;
  kcal: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
};

export type PlanTargets = {
  rows: PlanTargetRow[];
  mids: PlanTargetMid[];
};

export type PlanTargetInput = {
  /** Calories for an ordinary day, already adjusted for the goal. */
  baseKcal: number;
  weightKg: number;
  age: number | null;
  sex: Profile["sex"];
  goal: ProfileGoal;
  /** true = a higher-carb training day and a lower-carb rest day. */
  dayCycling: boolean;
};

/** Grams of protein per kg of body weight, by goal. */
const PROTEIN_G_PER_KG: Record<ProfileGoal, number> = {
  lose_weight: 2.0,
  gain_muscle: 1.8,
  maintain: 1.6,
};

/** Fat as a share of the day's calories: low edge, middle, high edge. */
const FAT_SHARE = { min: 0.24, mid: 0.28, max: 0.32 } as const;

/** Training days eat a little more than the base day, rest days a little less
 *  (about even over a four-day training week). Protein and fat stay put; the
 *  difference is carbohydrate. */
const TRAINING_FACTOR = 1.07;
const REST_FACTOR = 0.9;

/** Protein never takes more than this share of the day's calories. */
const PROTEIN_MAX_SHARE = 0.35;

/** Carbohydrate is what is left over, but never planned below this. */
const CARBS_FLOOR_G = 40;

/** Under 18 a plan is for maintenance or growth, never a deficit. */
export function effectiveGoal(age: number | null, goal: ProfileGoal): ProfileGoal {
  return age != null && age < 18 && goal === "lose_weight" ? "maintain" : goal;
}

/** The lowest daily calories a plan will ever prescribe. */
export function kcalFloor(sex: Profile["sex"], age: number | null): number {
  if (age != null && age < 18) return 1600;
  if (sex === "female") return 1200;
  if (sex === "male") return 1500;
  return 1350;
}

function roundTo(n: number, step: number): number {
  return Math.round(n / step) * step;
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

/**
 * The target table for a plan: one "both" row, or a "training" and a "rest"
 * row when the plan cycles. Calories are a ±4% range rounded to 50, macros a
 * range rounded to 5 g, with carbohydrate filling whatever calories protein
 * and fat leave over, so each row's midpoints add up to its calorie midpoint.
 */
export function planTargets(input: PlanTargetInput): PlanTargets {
  const goal = effectiveGoal(input.age, input.goal);
  const floor = kcalFloor(input.sex, input.age);
  const weightKg = clamp(input.weightKg, 30, 300);
  const base = Math.max(floor, input.baseKcal);

  // Protein and fat are fixed from the base day and shared by every day type.
  const proteinMid = Math.max(
    0.8 * weightKg,
    Math.min(PROTEIN_G_PER_KG[goal] * weightKg, (PROTEIN_MAX_SHARE * base) / 4),
  );
  const fatMid = (FAT_SHARE.mid * base) / 9;
  const fatMin = roundTo((FAT_SHARE.min * base) / 9, 5);
  const fatMax = roundTo((FAT_SHARE.max * base) / 9, 5);

  const build = (dayType: DayType, dayKcal: number): [PlanTargetRow, PlanTargetMid] => {
    const kcal = Math.max(floor, dayKcal);
    const carbsMid = Math.max(CARBS_FLOOR_G, (kcal - 4 * proteinMid - 9 * fatMid) / 4);
    return [
      {
        day_type: dayType,
        kcal_min: roundTo(kcal * 0.96, 50),
        kcal_max: roundTo(kcal * 1.04, 50),
        protein_min_g: roundTo(proteinMid * 0.9, 5),
        protein_max_g: roundTo(proteinMid * 1.1, 5),
        carbs_min_g: roundTo(carbsMid * 0.88, 5),
        carbs_max_g: roundTo(carbsMid * 1.12, 5),
        fat_min_g: fatMin,
        fat_max_g: fatMax,
      },
      {
        day_type: dayType,
        kcal: Math.round(kcal),
        protein_g: Math.round(proteinMid),
        carbs_g: Math.round(carbsMid),
        fat_g: Math.round(fatMid),
      },
    ];
  };

  const days: [PlanTargetRow, PlanTargetMid][] = input.dayCycling
    ? [build("training", base * TRAINING_FACTOR), build("rest", base * REST_FACTOR)]
    : [build("both", base)];

  return { rows: days.map((d) => d[0]), mids: days.map((d) => d[1]) };
}
