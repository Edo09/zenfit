# ZYRON — Routes

Routing is **file-based (expo-router 57)** under `app/`. There is no separate router config file — the `_layout.tsx` files ARE the config (full source in `layouts.md`). Route groups `(auth)`, `(onboarding)`, `(tabs)` do not appear in URLs. Navigation between groups is driven by `AuthGate` in `app/_layout.tsx`:

- no session → `/(auth)/login`
- session but onboarding not completed → `/(onboarding)`
- session + onboarded → `/(tabs)` (Home)

Screens push with the group-qualified href (e.g. `router.push("/(tabs)/routines/" + id)`).

## Route table

| URL path | Href used in code | File | Layout chain | Presentation |
|---|---|---|---|---|
| `/` (boot) | `/` | `app/index.tsx` | `app/_layout.tsx` (root Stack) | Splash-matching loader; AuthGate redirects |
| `/login` | `/(auth)/login` | `app/(auth)/login.tsx` | root → `app/(auth)/_layout.tsx` (headerless Stack) | Full screen |
| `/register` | `/(auth)/register` | `app/(auth)/register.tsx` | root → `(auth)/_layout.tsx` | Full screen (push) |
| `/` (onboarding) | `/(onboarding)` | `app/(onboarding)/index.tsx` | root → `app/(onboarding)/_layout.tsx` (headerless, no swipe-back) | Full screen, 5-step wizard |
| `/` (Home tab) | `/(tabs)` | `app/(tabs)/index.tsx` | root → `app/(tabs)/_layout.tsx` (Tabs + FloatingTabBar + RestTimerBar) | Tab root, no native header |
| `/routines` | `/(tabs)/routines` | `app/(tabs)/routines/index.tsx` | root → tabs → `routines/_layout.tsx` (Stack) | Tab root ("Entrena"), headerless |
| `/routines/:id` | `/(tabs)/routines/[id]` | `app/(tabs)/routines/[id].tsx` | root → tabs → routines Stack | Push, headerless (image hero); dock still visible |
| `/routines/create` | `/(tabs)/routines/create` | `app/(tabs)/routines/create.tsx` | root → tabs → routines Stack | Modal, native header "New routine" |
| `/meals` | `/(tabs)/meals` | `app/(tabs)/meals/index.tsx` | root → tabs → `meals/_layout.tsx` (Stack) | Tab root ("Nutrición"), headerless |
| `/meals/create` | `/(tabs)/meals/create?mealType=&date=&prefillName=&planOptionId=` | `app/(tabs)/meals/create.tsx` | root → tabs → meals Stack | Modal, native header "Add food" |
| `/meals/edit` | `/(tabs)/meals/edit?itemId=` | `app/(tabs)/meals/edit.tsx` | root → tabs → meals Stack | Modal, native header "Edit food" |
| `/progress` | `/(tabs)/progress` | `app/(tabs)/progress/index.tsx` | root → tabs → `progress/_layout.tsx` (Stack) | Tab root, headerless |
| `/progress/history` | `/(tabs)/progress/history` | `app/(tabs)/progress/history.tsx` | root → tabs → progress Stack | Push, native header "Historial" |
| `/profile` | `/(tabs)/profile?highlight=calorie-goal&ts=` | `app/(tabs)/profile.tsx` | root → tabs | Tab root ("Tú"), headerless |
| `/settings` | `/(tabs)/settings` | `app/(tabs)/settings.tsx` | root → tabs (hidden tab, `href: null`) | Native header "Settings" + custom back chevron; reached from Home menu / Profile gear |

Layout files: `app/_layout.tsx`, `app/(auth)/_layout.tsx`, `app/(onboarding)/_layout.tsx`, `app/(tabs)/_layout.tsx`, `app/(tabs)/routines/_layout.tsx`, `app/(tabs)/meals/_layout.tsx`, `app/(tabs)/progress/_layout.tsx`. `routines` and `meals` stacks set `unstable_settings.initialRouteName = "index"` so deep links always have a back target.

Dock tabs (order, label es / en, icon): Home `Inicio`/Home `home` · Routines `Entrena`/Train `dumbbell` · Meals `Nutrición`/Fuel `utensils` · Progress `Progreso`/Progress `chart-column` · Profile `Tú`/You `user`.

There is **no standalone exercise-detail route**: exercise detail UI lives inside `routines/[id].tsx` (expanded exercise card rows, immersive `ActiveWorkout` mode) plus the full-screen `ExerciseVideoModal` (`src/components/exercise-video-modal.tsx`).

---

## Key page summaries (from the actual render JSX)

### Home — `app/(tabs)/index.tsx` (525 lines)
`Screen` with pull-to-refresh. `HeaderPanel`: "Hola, {name}" (DisplayText 27) + long date, round overflow button opening a gluestack Actionsheet (Profile, Settings, Sign out). Then: dark **energy FeatureCard** (CapsLabel "energy left", on-track/over pill, 52px kcal remaining numeral, eaten · burned · goal line, cyan ProgressBar, 3 macro mini-bars P/C/F); "set calorie goal" hint pill if no goal; two **StatCards** (week streak, workouts this week); optional **"From your coach"** section with `CoachRoutineCard` (dark card, Coach pill, "today/tomorrow/in N days", Train now →); **"Up next"** `WorkoutCarousel` (216px photo cards, bottom fade, cyan "ready" pill, play button, capsule page dots) + `AIPlanCard` (violet AI card, Generate CTA → focus-chip dialog); **"Today's nutrition"** per-slot rows (icon tile, slot name, item count, kcal) or dashed empty state + dashed "Add {slot}" camera row; **"Recent activity"** list of today's logged workouts (check tile + name + minutes) or dashed empty state.

### Routines list — `app/(tabs)/routines/index.tsx` (193 lines)
Animated FlatList. Header: "My routines" + count. `SegmentedControl` Coach / Mine with count badges (only when coach-assigned routines exist). `AIPlanCard` on the Mine tab. `RoutineCard` rows (photo thumb, name, description, Coach / AI / day pills, chevron, trash). `EmptyState` per tab. Cyan `FAB` "New" on Mine tab. `ConfirmDialog` for delete.

### Routine detail / workout — `app/(tabs)/routines/[id].tsx` (935 lines)
Two modes. **Browsing**: 260px image hero (category photo + dark gradient fade) with translucent back/info round buttons, cyan "Assigned by coach" and "Every {day}" pills, 29px white title, description; "Exercise list" of exercise **Cards**: check-circle toggle, 80px demo tile (looping GIF thumb or "01" numeral + play), name + "4 × 8 · 60 kg", trash; a sunken **rest-timer row** (timer icon, mm:ss, "rest between sets" — tapping starts the global rest countdown); collapsible **"How to" steps** (numbered cyan-soft circles). Dashed "Add exercise" → inline `AddExerciseForm` (searchable catalog picker + sets/reps/weight). Sticky footer: cyan "Start workout" (+ secondary "Finish workout" once anything is checked). Dialogs: log-workout (duration + notes), routine info, remove-exercise confirm. **Immersive `ActiveWorkout`**: full hero-gradient screen — close button, routine name, elapsed timer; routine progress bar "n/N"; centered 160px demo tile; 33px exercise name + target line; **set pips** (done = cyan, current = wide white capsule); prev ‹ / cyan "Complete set" / › controls; "Finish workout" text link. `ExerciseVideoModal` plays the demo full-screen.

### Nutrition — `app/(tabs)/meals/index.tsx` (439 lines)
`HeaderPanel` "Diario" (or "Nutrición" when a coach plan exists) + `SegmentedControl` Plan / Supplements / Diary (only panes that exist). **Diary pane**: ‹ day › navigator (round buttons, Schibsted day label, "back to today"); summary **Card** with 104px calorie **Ring** + kcal left/over + P/C/F capsule bars; four `DiarySlot` cards (breakfast/lunch/dinner/snack: icon tile, slot name, kcal total, food rows on sunken tiles with optional 48px photo, portion, colored macro tags, kcal, trash; dashed camera "Add food" row); cyan FAB "Add food". **Plan pane**: `NutritionPlanView` (training/rest day-type segmented toggle, "today's target" kcal/P/C/F, coach notes, meal slots with options and "Log to my diary"). **Supplements pane**: `SupplementStackView` (tiers core/conditional/optional, schedule by timing, dose/purpose).

### Add food — `app/(tabs)/meals/create.tsx` (431 lines)
Modal: "Add to {slot}" title + date; dark **FeatureCard "Scan your meal"** (cyan camera tile, Take photo / From gallery) or the picked photo with "AI estimate" chip; food-name Input with search icon; slot Chips; violet AI-estimate checkbox card; manual nutrition inputs when AI is off/offline; sticky cyan "Add to diary" footer.

### Progress — `app/(tabs)/progress/index.tsx` (341 lines)
`HeaderPanel` "Progreso". Week / Month `PeriodToggle`. Dark **HeroCard** (compliance Ring "3/4 sessions", title + plan subtitle, cyan streak pill; Mon–Sun day markers done/today/planned/rest or monthly week pills; trio stats minutes · kcal burned · volume). **WeightCard** (body weight, 30-day delta, BMI line, `LineChart` trend, quick log input). **StrengthCard** (weekly volume, ±% delta, 8-week bar chart with cyan current bar, PR list with violet trophies). **NutritionCard** (daily kcal bars vs goal line, avg kcal / protein per day / days on target, macro split bar). **MusclesCard** (sets per muscle group bars, amber imbalance alert). **InsightCard** (AI/rule weekly analysis with action chips). **AchievementChips** row. **HistorySection** (collapsible recent logs, "see all" → history). Cyan FAB "Log workout" → modal card form (routine chips, duration, notes). Loading = `SkeletonDashboard`.

### Progress history — `app/(tabs)/progress/history.tsx` (180 lines)
SectionList grouped This week / Last week / Earlier, 3 compact StatCards (sessions, trained time, exercises), log Cards (dumbbell tile, routine name, date, minutes pill, notes, completed-exercise checklist, trash).

### Profile — `app/(tabs)/profile.tsx` (784 lines)
`Screen` with sticky "Save changes" footer. Identity row (56px cyan avatar initial, name, email, gear → Settings). Dark goal **FeatureCard** (target icon, goal name, kcal). `CoachSection` (coach card with avatar + WhatsApp button, `MembershipCard`) — only when a coach exists. Cards: **Personal data** (3 tap-to-edit StatTiles age/height/weight, male/female pill toggle); **Daily activity** (radio ActivityOptions sedentary/active/very active, desk/physical profession cards); **Goal** (lose weight / gain muscle / maintain radios); **Nutrition goal** (cyan-soft recommended kcal with "Use" button, "or define your own" divider, kcal input; flashes cyan border when deep-linked from Home); **Training plan** (days/week + session duration SelectFields, Mon–Sun day Chips, amber mismatch hint).

### Settings — `app/(tabs)/settings.tsx` (195 lines)
CapsLabel "Preferences" card with rows (icon tile, label, value, chevron): Theme (light/dark), Language (es/en), Weight unit (kg/lb). `CoachSection`. "Account" card: email, change password (expands two password Inputs + button), sign out (red).

### Login / Register — `app/(auth)/login.tsx` (135), `app/(auth)/register.tsx` (159)
Centered: ES/EN pill top-right, `BrandMark` (150px) + Orbitron tagline in ZYRON blue, large email/password Inputs with icons, error box, cyan "Log in", "or" divider, secondary "Create account". Register: BrandMark 132 + "Create account" title, name/email/password, confirm-email success state.

### Onboarding — `app/(onboarding)/index.tsx` (632 lines)
5-step wizard: back button, centered wordmark text (still reads "habbito" — stale branding), Skip; segmented progress bar; steps Personal data (age, sex) → Body measurements (height, weight + unit) → Lifestyle (activity, profession) → Goal → Training plan (days, duration, available days); slide transitions; cyan "Continue →" / "Start training".
