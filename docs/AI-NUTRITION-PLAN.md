# AI nutrition plan (self-made)

A client with no coach plan can build their own nutrition plan with AI: answer a
few questions, read the draft, save it. It lives in the Plan pane of the
Nutrición tab and renders with the same view as a coach's plan, with a violet
"IA" chip instead of the cobalt "Coach" one.

## Turn it on (once per Supabase project)

Run `supabase/migrations/20261121120000_ai_nutrition_plans.sql` in the Supabase
SQL editor. Until it is applied, generating works but saving shows "Esta función
aún no está activa", and nothing else breaks.

The project is shared with Hokage, so the migration applies to both apps. It is
additive: no Hokage code writes an `'ai'` plan, coach saves and assignments are
unchanged, and the Hokage client app would render an `'ai'` plan like any other.

`supabase/zyron_database_setup.sql` is generated from the migrations and does
not include this one; regenerate it before using it to set up a new project.

## The flow

1. Nutrición, Plan pane, with no plan: the invitation (`ai-plan-empty.tsx`). The
   diary stays the pane people land on until there is a plan or a stack.
2. `meals/ai-plan.tsx`, form: goal, meals per day, how they eat, foods to avoid,
   anything else, same calories every day or by training day. It shows the
   calculated target live. Answers are remembered per user on the device
   (`lib/ai-plan-answers.ts`).
3. Generate, then the preview (the real `NutritionPlanView`), then Save,
   "Generar otro", or "Cambiar respuestas". Nothing is saved until Save.
4. A saved plan shows "Crear un plan nuevo" (replaces it) and "Eliminar plan"
   under it (`ai-plan-actions.tsx`).

## Rules that matter

- **The app decides the numbers, the model only picks foods.** Calories and
  macros come from `utils/nutrition-targets.ts`: the profile's calorie goal when
  the plan's goal is the profile's goal (so the diary and the plan agree),
  otherwise the app's own recommendation; floors of 1500 / 1200 / 1350 kcal
  (male / female / other) and 1600 under 18; no deficit under 18; protein by
  goal, capped at 35% of calories; fat 24 to 32%; carbohydrate is the remainder;
  by-training plans run +7% on training days and -10% on rest days. The model is
  handed these as fixed targets and never writes any.
- **Model output is untrusted.** `utils/nutrition-plan-draft.ts` `sanitizeDraft`
  caps every string, checks every enum, drops foods that use something the
  person said they avoid (a "sin lactosa" product still passes), makes sure
  every option is a meal on both kinds of day, drops sentences that quote
  calorie or macro figures or leak internal tags, and replaces a name with a
  digit in it. A plan with a slot that came back thin gets one retry and the
  better answer wins. The prompt is in the same file.
- **A coach's plan always wins.** `save_my_nutrition_plan` refuses with
  `coach_plan_active` while a coach plan is active; a coach assigning a plan
  archives the client's AI plan (the existing single-active trigger).
  `useHasCoach` ignores AI plans, so a self-made plan never turns on the coaching
  surfaces.
- **Writing goes through one door.** Clients still have no INSERT/UPDATE policy
  on the plan tables; `save_my_nutrition_plan` (SECURITY DEFINER) builds the
  whole graph for `auth.uid()` only, with `source = 'ai'`, and bounds sizes and
  text lengths. Replacing a plan archives the old one and keeps the three newest
  archived. The only direct write is a delete policy for your own `'ai'` plan.
- **Training days.** A by-training plan decides today's type from the client's
  own routines (`use-nutrition-plan.ts`); a coach plan still follows the
  coach-assigned ones. The toggle on the plan overrides either.
- **Safety copy.** The form and the saved plan say it is a general guide, not
  medical advice, and the form says to check with a professional first with a
  health condition, pregnancy, or under 18.

## AI access

Generation calls Groq with a Gemini fallback straight from the app through
`services/llm.ts`, like the other AI features, so the keys are in the app bundle
until the key proxy mentioned in the project notes exists. A plan call is one
request (two when the first answer is thin).

## How it was checked

The pure modules ran in Node with a real model for several made-up people (flat,
by-training, vegetarian, vegan, English and Spanish); the migration and function
ran on an in-memory Postgres including the row-level security, coach
precedence, malformed payloads, the archive cap and re-running it; the screens
were exercised in a browser in dark and light, in both languages, at 360 and 390
px, with the model and the save stubbed. It was not tested on a physical device.
