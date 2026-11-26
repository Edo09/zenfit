# ZYRON — Page Dependency Trees

Recursive local-import trees (alias `@/*` → repo root per `tsconfig.json`, plus relative imports; node_modules skipped) for the 10 key pages. Line counts in parentheses.

Conventions:
- `[gluestack]` = `components/ui/*` base component (not traced further). `[theme]` = token/theme module. `[logic]` = hooks/utils/services/providers/i18n — data only, they render no UI (listed, not expanded). Type-only imports are omitted.
- `^` = already listed earlier in the same tree (subtree shown at first occurrence).
- Imports through the barrel `@/src/components/ui` are resolved to the concrete primitive files actually used.
- **Common base omitted from every tree** (used by virtually every UI file): `src/tw/index.tsx` (132), `src/tw/animated.tsx` (27), `src/utils/cn.ts` (6), `src/theme/colors.ts` (127), `src/lib/motion.tsx` (111), `src/components/ui/icon.tsx` (225). Include them whenever passing UI context.
- **Shared chrome around every tab page** (not imported by the page itself, but always on screen): `app/_layout.tsx` (223) → `app/(tabs)/_layout.tsx` (67) → `src/components/floating-tab-bar.tsx` (119) + `src/components/rest-timer-bar.tsx` (214) + `src/components/offline-banner.tsx` (103). Full source in `layouts.md`; tokens in `theme.md`.

Suggested minimal context per page = entry file + the non-logic files in its tree + common base + `src/global.css` / theme summary.

## / (Home tab) (Home dashboard)

Entry: `app/(tabs)/index.tsx` (525 lines)

Layout chain: root `app/_layout.tsx` → `app/(tabs)/_layout.tsx` (dock). Draws its own `HeaderPanel`; menu via gluestack Actionsheet.

Dependencies:
```
- components/ui/actionsheet/index.tsx (469) [gluestack]
- src/components/ai-plan-card.tsx (285)
  - components/ui/alert-dialog/index.tsx (256) [gluestack]
  - src/components/ui/button.tsx (169)
    - components/ui/button/index.tsx (255) [gluestack]
    - src/components/ui/spinner.tsx (30)
      - components/ui/spinner/index.tsx (47) [gluestack]
  - src/components/ui/typography.tsx (101)
  - src/components/ui/card.tsx (92)
    - components/ui/card/index.tsx (23) [gluestack]
  - src/components/ui/chip.tsx (69)
  - src/components/ui/toast.tsx (117)
  - src/hooks/use-auth.ts (44) [logic]
  - src/hooks/use-exercises.ts (25) [logic]
  - src/hooks/use-profile.ts (71) [logic]
  - src/hooks/use-routines.ts (224) [logic]
  - src/lib/online.ts (23) [logic]
  - src/services/ai-routine.ts (208) [logic]
- src/components/coach-routine-card.tsx (77)
  - src/components/ui/typography.tsx (101) ^
  - src/components/ui/card.tsx (92) ^
  - src/utils/assigned-routine.ts (72) [logic]
  - src/utils/day-label.ts (14) [logic]
- src/components/stat-card.tsx (80)
  - src/components/ui/card.tsx (92) ^
  - src/components/ui/typography.tsx (101) ^
- src/components/ui/typography.tsx (101) ^
- src/components/ui/card.tsx (92) ^
- src/components/ui/error-state.tsx (36)
  - src/components/ui/button.tsx (169) ^
- src/components/ui/header-panel.tsx (28)
- src/components/ui/spinner.tsx (30) ^
- src/components/ui/progress-bar.tsx (63)
- src/components/ui/screen.tsx (91)
- src/components/ui/section-header.tsx (26)
  - src/components/ui/typography.tsx (101) ^
- src/components/workout-carousel.tsx (214)
  - src/components/ui/typography.tsx (101) ^
  - src/theme/layout.ts (7) [theme]
  - src/theme/theme-store.ts (73) [theme]
  - src/types/database.ts (488) [logic]
  - src/utils/routine-image.ts (116) [logic]
- src/hooks/use-meals.ts (263) [logic]
- src/hooks/use-progress.ts (100) [logic]
- src/hooks/use-refresh-on-focus.ts (21) [logic]
- src/utils/calories.ts (108) [logic]
- src/utils/dates.ts (42) [logic]
- src/utils/meal-slots.ts (13) [logic]
- src/utils/progress.ts (753) [logic]
```

## /routines (Routines list) (Train tab)

Entry: `app/(tabs)/routines/index.tsx` (193 lines)

Layout chain: root → tabs → `app/(tabs)/routines/_layout.tsx` (Stack, index headerless).

Dependencies:
```
- src/components/ai-plan-card.tsx (285)
  - components/ui/alert-dialog/index.tsx (256) [gluestack]
  - src/components/ui/button.tsx (169)
    - components/ui/button/index.tsx (255) [gluestack]
    - src/components/ui/spinner.tsx (30)
      - components/ui/spinner/index.tsx (47) [gluestack]
  - src/components/ui/typography.tsx (101)
  - src/components/ui/card.tsx (92)
    - components/ui/card/index.tsx (23) [gluestack]
  - src/components/ui/chip.tsx (69)
  - src/components/ui/toast.tsx (117)
  - src/hooks/use-auth.ts (44) [logic]
  - src/hooks/use-exercises.ts (25) [logic]
  - src/hooks/use-profile.ts (71) [logic]
  - src/hooks/use-routines.ts (224) [logic]
  - src/lib/online.ts (23) [logic]
  - src/services/ai-routine.ts (208) [logic]
- src/components/empty-state.tsx (44)
  - src/components/ui/button.tsx (169) ^
  - src/components/ui/typography.tsx (101) ^
- src/components/routine-card.tsx (94)
  - src/components/ui/card.tsx (92) ^
  - src/components/ui/typography.tsx (101) ^
  - src/utils/day-label.ts (14) [logic]
  - src/utils/routine-image.ts (116) [logic]
- src/components/ui/dialog.tsx (77)
  - components/ui/alert-dialog/index.tsx (256) [gluestack] ^
  - src/components/ui/button.tsx (169) ^
- src/components/ui/typography.tsx (101) ^
- src/components/ui/error-state.tsx (36)
  - src/components/ui/button.tsx (169) ^
- src/components/ui/fab.tsx (56)
  - src/components/floating-tab-bar.tsx (119)
- src/components/ui/header-panel.tsx (28)
- src/components/ui/spinner.tsx (30) ^
- src/components/ui/segmented-control.tsx (86)
- src/components/ui/toast.tsx (117) ^
- src/hooks/use-refresh-on-focus.ts (21) [logic]
```

## /routines/:id (Routine detail + Active workout + Exercise detail UI) (Workout)

Entry: `app/(tabs)/routines/[id].tsx` (935 lines)

Layout chain: root → tabs → routines Stack (headerless; image hero). Exercise detail UI = exercise Cards (how-to steps, rest row) + immersive `ActiveWorkout` + `HeroIconButton` (all local to this file) + `src/components/exercise-video-modal.tsx`. Rest countdown renders in `src/components/rest-timer-bar.tsx` (tabs layout).

Dependencies:
```
- components/ui/alert-dialog/index.tsx (256) [gluestack]
- src/components/add-exercise-form.tsx (158)
  - src/components/ui/button.tsx (169)
    - components/ui/button/index.tsx (255) [gluestack]
    - src/components/ui/spinner.tsx (30)
      - components/ui/spinner/index.tsx (47) [gluestack]
  - src/components/ui/card.tsx (92)
    - components/ui/card/index.tsx (23) [gluestack]
  - src/components/ui/input.tsx (97)
    - components/ui/input/index.tsx (115) [gluestack]
  - src/components/ui/searchable-select.tsx (207)
  - src/components/ui/toast.tsx (117)
  - src/hooks/use-exercises.ts (25) [logic]
  - src/lib/weight-unit.ts (72) [logic]
  - src/utils/progress.ts (753) [logic]
- src/components/exercise-video-modal.tsx (100)
- src/components/floating-tab-bar.tsx (119)
- src/components/ui/button.tsx (169) ^
- src/components/ui/card.tsx (92) ^
- src/components/ui/typography.tsx (101)
- src/components/ui/dialog.tsx (77)
  - components/ui/alert-dialog/index.tsx (256) [gluestack] ^
  - src/components/ui/button.tsx (169) ^
- src/components/ui/input.tsx (97) ^
- src/components/ui/spinner.tsx (30) ^
- src/components/ui/progress-bar.tsx (63)
- src/components/ui/screen.tsx (91)
- src/components/ui/toast.tsx (117) ^
- src/hooks/use-auth.ts (44) [logic]
- src/hooks/use-profile.ts (71) [logic]
- src/hooks/use-progress.ts (100) [logic]
- src/hooks/use-routines.ts (224) [logic]
- src/lib/online.ts (23) [logic]
- src/providers/rest-timer-provider.tsx (216) [logic]
- src/utils/day-label.ts (14) [logic]
- src/utils/routine-image.ts (116) [logic]
```

## /meals (Nutrition) (Fuel tab: Plan / Supplements / Diary)

Entry: `app/(tabs)/meals/index.tsx` (439 lines)

Layout chain: root → tabs → `app/(tabs)/meals/_layout.tsx` (Stack, index headerless).

Dependencies:
```
- src/components/diary-slot.tsx (166)
  - src/components/ui/card.tsx (92)
    - components/ui/card/index.tsx (23) [gluestack]
  - src/components/ui/typography.tsx (101)
  - src/services/meal-photos.ts (53) [logic]
- src/components/nutrition/nutrition-plan-view.tsx (291)
  - src/components/ui/typography.tsx (101) ^
  - src/components/ui/card.tsx (92) ^
  - src/components/ui/segmented-control.tsx (86)
  - src/utils/nutrition-plan.ts (133) [logic]
- src/components/nutrition/supplement-stack-view.tsx (126)
  - src/components/ui/typography.tsx (101) ^
  - src/components/ui/card.tsx (92) ^
- src/components/progress/ring.tsx (61)
- src/components/ui/card.tsx (92) ^
- src/components/ui/typography.tsx (101) ^
- src/components/ui/dialog.tsx (77)
  - components/ui/alert-dialog/index.tsx (256) [gluestack]
  - src/components/ui/button.tsx (169)
    - components/ui/button/index.tsx (255) [gluestack]
    - src/components/ui/spinner.tsx (30)
      - components/ui/spinner/index.tsx (47) [gluestack]
- src/components/ui/error-state.tsx (36)
  - src/components/ui/button.tsx (169) ^
- src/components/ui/fab.tsx (56)
  - src/components/floating-tab-bar.tsx (119)
- src/components/ui/header-panel.tsx (28)
- src/components/ui/spinner.tsx (30) ^
- src/components/ui/progress-bar.tsx (63)
- src/components/ui/screen.tsx (91)
- src/components/ui/segmented-control.tsx (86) ^
- src/components/ui/toast.tsx (117)
- src/hooks/use-auth.ts (44) [logic]
- src/hooks/use-meals.ts (263) [logic]
- src/hooks/use-nutrition-plan.ts (102) [logic]
- src/hooks/use-profile.ts (71) [logic]
- src/hooks/use-refresh-on-focus.ts (21) [logic]
- src/hooks/use-supplement-plan.ts (57) [logic]
- src/utils/calories.ts (108) [logic]
- src/utils/dates.ts (42) [logic]
- src/utils/meal-slots.ts (13) [logic]
```

## /meals/create (Add food / photo log) (Modal)

Entry: `app/(tabs)/meals/create.tsx` (431 lines)

Layout chain: root → tabs → meals Stack (modal with native header "Add food").

Dependencies:
```
- src/components/ui/button.tsx (169)
  - components/ui/button/index.tsx (255) [gluestack]
  - src/components/ui/spinner.tsx (30)
    - components/ui/spinner/index.tsx (47) [gluestack]
- src/components/ui/typography.tsx (101)
- src/components/ui/chip.tsx (69)
- src/components/ui/card.tsx (92)
  - components/ui/card/index.tsx (23) [gluestack]
- src/components/ui/input.tsx (97)
  - components/ui/input/index.tsx (115) [gluestack]
- src/components/ui/screen.tsx (91)
- src/components/ui/toast.tsx (117)
- src/components/floating-tab-bar.tsx (119)
- src/hooks/use-auth.ts (44) [logic]
- src/hooks/use-meals.ts (263) [logic]
- src/lib/online.ts (23) [logic]
- src/services/ai-nutrition.ts (121) [logic]
- src/services/meal-photos.ts (53) [logic]
- src/utils/dates.ts (42) [logic]
- src/utils/meal-slots.ts (13) [logic]
```

## /progress (Progress dashboard) (Progress tab)

Entry: `app/(tabs)/progress/index.tsx` (341 lines)

Layout chain: root → tabs → `app/(tabs)/progress/_layout.tsx` (Stack, index headerless). Related push screen: `app/(tabs)/progress/history.tsx` (180) → `stat-card.tsx`, `empty-state.tsx`, `ui/card.tsx`, `ui/dialog.tsx`, `ui/typography.tsx`.

Dependencies:
```
- src/components/progress/achievement-chips.tsx (76)
  - src/lib/weight-unit.ts (72) [logic]
- src/components/progress/hero-card.tsx (241)
  - src/components/progress/ring.tsx (61)
  - src/components/ui/typography.tsx (101)
  - src/components/ui/card.tsx (92)
    - components/ui/card/index.tsx (23) [gluestack]
  - src/utils/progress.ts (753) [logic]
- src/components/progress/history-section.tsx (133)
  - src/components/empty-state.tsx (44)
    - src/components/ui/button.tsx (169)
      - components/ui/button/index.tsx (255) [gluestack]
      - src/components/ui/spinner.tsx (30)
        - components/ui/spinner/index.tsx (47) [gluestack]
    - src/components/ui/typography.tsx (101) ^
  - src/components/ui/card.tsx (92) ^
  - src/components/ui/typography.tsx (101) ^
- src/components/progress/insight-card.tsx (125)
  - src/components/ui/card.tsx (92) ^
  - src/components/ui/typography.tsx (101) ^
- src/components/progress/muscles-card.tsx (93)
  - src/components/ui/card.tsx (92) ^
  - src/components/ui/typography.tsx (101) ^
- src/components/progress/nutrition-card.tsx (182)
  - src/components/ui/card.tsx (92) ^
  - src/components/ui/typography.tsx (101) ^
  - src/utils/dates.ts (42) [logic]
- src/components/progress/period-toggle.tsx (26)
  - src/components/ui/segmented-control.tsx (86)
- src/components/progress/skeleton-dashboard.tsx (60)
  - src/components/ui/card.tsx (92) ^
- src/components/progress/strength-card.tsx (128)
  - src/components/ui/typography.tsx (101) ^
  - src/components/ui/card.tsx (92) ^
- src/components/progress/weight-card.tsx (199)
  - src/components/progress/line-chart.tsx (91)
  - src/components/ui/button.tsx (169) ^
  - src/components/ui/card.tsx (92) ^
  - src/components/ui/typography.tsx (101) ^
  - src/components/ui/toast.tsx (117)
  - src/components/ui/input.tsx (97)
    - components/ui/input/index.tsx (115) [gluestack]
- src/components/ui/button.tsx (169) ^
- src/components/ui/card.tsx (92) ^
- src/components/ui/chip.tsx (69)
- src/components/ui/dialog.tsx (77)
  - components/ui/alert-dialog/index.tsx (256) [gluestack]
  - src/components/ui/button.tsx (169) ^
- src/components/ui/typography.tsx (101) ^
- src/components/ui/error-state.tsx (36)
  - src/components/ui/button.tsx (169) ^
- src/components/ui/fab.tsx (56)
  - src/components/floating-tab-bar.tsx (119)
- src/components/ui/header-panel.tsx (28)
- src/components/ui/input.tsx (97) ^
- src/components/ui/toast.tsx (117) ^
- src/hooks/use-progress-dashboard.ts (389) [logic]
- src/hooks/use-refresh-on-focus.ts (21) [logic]
- src/hooks/use-routines.ts (224) [logic]
```

## /profile (Profile) (You tab)

Entry: `app/(tabs)/profile.tsx` (784 lines)

Layout chain: root → tabs (no header). Local sub-components in-file: `StatTile`, `ActivityOption`, `ProfessionCard`.

Dependencies:
```
- src/components/coach-section.tsx (70)
  - src/components/membership-card.tsx (106)
    - src/components/ui/typography.tsx (101)
    - src/components/ui/card.tsx (92)
      - components/ui/card/index.tsx (23) [gluestack]
  - src/components/ui/button.tsx (169)
    - components/ui/button/index.tsx (255) [gluestack]
    - src/components/ui/spinner.tsx (30)
      - components/ui/spinner/index.tsx (47) [gluestack]
  - src/components/ui/card.tsx (92) ^
  - src/components/ui/typography.tsx (101) ^
  - src/hooks/use-coach.ts (45) [logic]
  - src/hooks/use-membership.ts (30) [logic]
- src/components/floating-tab-bar.tsx (119)
- src/components/ui/button.tsx (169) ^
- src/components/ui/typography.tsx (101) ^
- src/components/ui/card.tsx (92) ^
- src/components/ui/chip.tsx (69)
- src/components/ui/spinner.tsx (30) ^
- src/components/ui/screen.tsx (91)
- src/components/ui/select-field.tsx (84)
  - components/ui/select/index.tsx (264) [gluestack]
- src/components/ui/toast.tsx (117)
- src/lib/weight-unit.ts (72) [logic]
- src/hooks/use-auth.ts (44) [logic]
- src/hooks/use-profile.ts (71) [logic]
- src/utils/calories.ts (108) [logic]
```

## /settings (Settings) (Hidden tab)

Entry: `app/(tabs)/settings.tsx` (195 lines)

Layout chain: root → tabs (native header + back chevron). Local: `SettingsRow`, `ChangePasswordRows`.

Dependencies:
```
- src/components/coach-section.tsx (70)
  - src/components/membership-card.tsx (106)
    - src/components/ui/typography.tsx (101)
    - src/components/ui/card.tsx (92)
      - components/ui/card/index.tsx (23) [gluestack]
  - src/components/ui/button.tsx (169)
    - components/ui/button/index.tsx (255) [gluestack]
    - src/components/ui/spinner.tsx (30)
      - components/ui/spinner/index.tsx (47) [gluestack]
  - src/components/ui/card.tsx (92) ^
  - src/components/ui/typography.tsx (101) ^
  - src/hooks/use-coach.ts (45) [logic]
  - src/hooks/use-membership.ts (30) [logic]
- src/components/ui/button.tsx (169) ^
- src/components/ui/typography.tsx (101) ^
- src/components/ui/card.tsx (92) ^
- src/components/ui/input.tsx (97)
  - components/ui/input/index.tsx (115) [gluestack]
- src/components/ui/screen.tsx (91)
- src/components/ui/toast.tsx (117)
- src/theme/theme-mode.ts (98) [theme]
- src/theme/theme-store.ts (73) [theme]
- src/hooks/use-auth.ts (44) [logic]
- src/i18n/index.ts (33) [logic]
- src/lib/online.ts (23) [logic]
- src/lib/weight-unit.ts (72) [logic]
- src/utils/supabase.ts (14) [logic]
```

## /(onboarding) (Onboarding wizard) (5 steps)

Entry: `app/(onboarding)/index.tsx` (632 lines)

Layout chain: root → `app/(onboarding)/_layout.tsx` (headerless). Local: segmented `ProgressBar`/`ProgressSegment` and per-step option cards.

Dependencies:
```
- src/components/ui/button.tsx (169)
  - components/ui/button/index.tsx (255) [gluestack]
  - src/components/ui/spinner.tsx (30)
    - components/ui/spinner/index.tsx (47) [gluestack]
- src/components/ui/chip.tsx (69)
- src/components/ui/typography.tsx (101)
- src/components/ui/input.tsx (97)
  - components/ui/input/index.tsx (115) [gluestack]
- src/components/ui/screen.tsx (91)
- src/components/ui/toast.tsx (117)
- src/hooks/use-auth.ts (44) [logic]
- src/hooks/use-profile.ts (71) [logic]
- src/lib/weight-unit.ts (72) [logic]
```

## /login (Login) (Auth)

Entry: `app/(auth)/login.tsx` (135 lines)

Layout chain: root → `app/(auth)/_layout.tsx` (headerless). Register (`app/(auth)/register.tsx`, 159) has nearly the same tree (adds `src/components/ui/typography.tsx`; no i18n/online).

Dependencies:
```
- src/components/brand-mark.tsx (104)
- src/components/ui/button.tsx (169)
  - components/ui/button/index.tsx (255) [gluestack]
  - src/components/ui/spinner.tsx (30)
    - components/ui/spinner/index.tsx (47) [gluestack]
- src/components/ui/input.tsx (97)
  - components/ui/input/index.tsx (115) [gluestack]
- src/components/ui/screen.tsx (91)
- src/hooks/use-auth.ts (44) [logic]
- src/i18n/index.ts (33) [logic]
- src/lib/online.ts (23) [logic]
```

