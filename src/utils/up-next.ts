import type { RoutineWithExercises } from "@/src/types/database";
import { pickAssignedRoutine } from "@/src/utils/assigned-routine";

export type UpNext = {
  routine: RoutineWithExercises;
  /** 0 = today, null = not pinned to a weekday ("whenever"). */
  daysAway: number | null;
};

/**
 * The one routine to put in front of the user right now. Looks at coach
 * assignments and the user's own routines separately and takes whichever is
 * soonest (a coach's session wins a tie); a routine pinned to no weekday only
 * wins when nothing is scheduled. Returns null when there are no routines.
 */
export function pickUpNext(
  assigned: RoutineWithExercises[],
  mine: RoutineWithExercises[],
): UpNext | null {
  const a = pickAssignedRoutine(assigned);
  const m = pickAssignedRoutine(mine);
  const rank = (p: UpNext | null) => (p == null ? 99 : (p.daysAway ?? 50));
  if (a == null && m == null) return mine[0] ? { routine: mine[0], daysAway: null } : null;
  return rank(a) <= rank(m) ? a : m;
}

/**
 * Rough session length in minutes: ~45s of work per set plus the prescribed
 * rest, rounded to the nearest 5. Null when the routine has no exercises, so
 * the UI shows nothing rather than "0 min".
 */
export function estimateMinutes(routine: RoutineWithExercises): number | null {
  if (routine.routine_exercises.length === 0) return null;
  const seconds = routine.routine_exercises.reduce(
    (sum, ex) => sum + ex.sets * (45 + ex.rest_seconds),
    0,
  );
  return Math.max(10, Math.round(seconds / 60 / 5) * 5);
}

export function totalSets(routine: RoutineWithExercises): number {
  return routine.routine_exercises.reduce((sum, ex) => sum + ex.sets, 0);
}
