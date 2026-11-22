import { useMutation, useQueryClient } from "@tanstack/react-query";

import { useAuth } from "@/src/hooks/use-auth";
import { qk } from "@/src/lib/query-keys";
import { draftToPayload, type PlanDraft } from "@/src/utils/nutrition-plan-draft";
import { supabase } from "@/src/utils/supabase";

// Writing the client's OWN nutrition plan (the AI builder). Everything goes
// through the save_my_nutrition_plan function and the "client deletes own ai
// nutrition_plans" policy from 20261121120000_ai_nutrition_plans.sql; the
// tables stay read-only for clients otherwise. Both need a connection, so
// neither goes through the offline outbox.

export type SavePlanErrorKind =
  /** A coach's plan is active and always wins. */
  | "coach_plan_active"
  /** The migration isn't applied on this database yet. */
  | "unavailable"
  | "offline"
  | "failed";

export class SavePlanError extends Error {
  readonly kind: SavePlanErrorKind;

  constructor(kind: SavePlanErrorKind, message: string) {
    super(message);
    this.name = "SavePlanError";
    this.kind = kind;
  }
}

export const savePlanErrorKind = (e: unknown): SavePlanErrorKind =>
  e instanceof SavePlanError ? e.kind : "failed";

function toSaveError(error: { message?: string; code?: string }): SavePlanError {
  const message = error.message ?? "";
  if (/coach_plan_active/.test(message)) return new SavePlanError("coach_plan_active", message);
  // PostgREST: function missing from the schema cache; Postgres: undefined function.
  if (
    error.code === "PGRST202" ||
    error.code === "42883" ||
    /could not find the function/i.test(message)
  ) {
    return new SavePlanError("unavailable", message);
  }
  if (/failed to fetch|network request failed|network error/i.test(message)) {
    return new SavePlanError("offline", message);
  }
  return new SavePlanError("failed", message);
}

/** Save a reviewed draft as the client's active plan. Resolves once the plan is
 *  in the cache, so the screen it returns to already shows it. */
export function useSaveMyNutritionPlan() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const key = qk.nutritionPlan(user?.id);

  return useMutation({
    mutationFn: async (draft: PlanDraft): Promise<string> => {
      const payload = draftToPayload(draft);
      const { data, error } = await supabase.rpc("save_my_nutrition_plan", {
        p_header: payload.header,
        p_targets: payload.targets,
        p_meals: payload.meals,
      });
      if (error) throw toSaveError(error);
      return data as string;
    },
    // Returned, so mutateAsync waits for the refetch.
    onSuccess: () => queryClient.invalidateQueries({ queryKey: key }),
    // A refusal usually means our copy is stale (a coach plan we haven't seen).
    onError: () => queryClient.invalidateQueries({ queryKey: key }),
  });
}

/** Delete the client's own AI plan. The diary is untouched. */
export function useDeleteMyNutritionPlan() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const key = qk.nutritionPlan(user?.id);

  return useMutation({
    mutationFn: async (planId: string): Promise<void> => {
      // select() so a delete the policy silently filtered out is noticed.
      const { data, error } = await supabase
        .from("nutrition_plans")
        .delete()
        .eq("id", planId)
        .eq("source", "ai")
        .select("id");
      if (error) throw toSaveError(error);
      if (data == null || data.length === 0) throw new SavePlanError("failed", "nothing deleted");
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: key }),
  });
}
