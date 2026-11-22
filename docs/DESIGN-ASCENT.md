# Design system: Ascent

The visual identity of the Zyron app. It is built from the ZYRON mark (two
nested up-chevrons in Zyron Blue on black), and it is deliberately unlike the
Hokage app, which shares this codebase's history: no red, no skew, no
all-caps poster type, and no stack of identical rounded cards.

Dark is the native default (`theme-mode.ts`), so dark leads and light follows.

## The rules

1. **One cobalt moment per screen.** Zyron Blue (`#1A56F0`) is spent on one
   big field (Home's next session, the active workout, sign-in, the profile
   goal card, the add-food scan card) plus actions. Everything else is neutral.
2. **Flush over boxed.** Lists are rows divided by hairlines. A box (`Card`)
   is only for something that is genuinely a *thing*: a routine photo tile, the
   AI plan, a membership. Dense screens use `Section` (air + a hairline above).
3. **Sentence case, no eyebrows.** No uppercase labels, no label above every
   heading, no `a · b · c` meta strings, no trailing `→`. Lifting notation is
   `4 × 8 @ 60 kg`. `CapsLabel` keeps its name but renders a quiet caption.
4. **The chevron carries information.** Rank stripes = consecutive training
   weeks (`ChevronStack`); a sliding peak marks the active dock tab; the
   tone-on-tone mark bleeds off cobalt fields (`ChevronWatermark`). Never
   sprinkled as decoration.
5. **Plate colors are data.** Protein cobalt, carbs sun, fat coral (the colors
   of barbell plates). AI is violet and appears only on AI features.
6. **One motion moment.** The plate bar grows once on load. Entrances are a
   plain fade; presses scale 0.97. No staggered slide-ups.

## Tokens

All colors come from one table, mirrored in four files that **must change
together**: `src/theme/colors.ts`, `src/global.css`,
`src/theme/theme-overrides.css` (web toggle), and
`components/ui/gluestack-ui-provider/config.ts`.

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `brandPrimary` | `#1A56F0` | `#1A56F0` | Fill: field, actions. Text on it is `onAccent` (white) |
| `brandPrimaryDark` | `#1A56F0` | `#6C97FF` | Cobalt as a *foreground* (cobalt is only 3.4:1 on the dark canvas) |
| `brandDark` | `#F5F5F2` | `#050506` | Canvas |
| `brandLight` | `#0D0E12` | `#F2F3F5` | Ink |
| `fieldDeep` / `fieldTint` | `#0B3FD4` / `#3D74FF` | same | Tone-on-tone shapes on a cobalt field |
| `onFieldDim` | 86% white | 86% white | Secondary text on cobalt (`onHeroDim` is only 2.9:1 there) |
| `macroProtein` / `Carbs` / `Fat` | `#1A56F0` / `#F0A400` / `#F25C3A` | `#6C97FF` / `#FFC21A` / `#FF7A59` | Plate colors |
| `brandAccent` | `#7A2FE0` | `#B48BFF` | AI only |

Radius scale (`global.css`, overrides Tailwind): controls 12–14, panels 20
(`rounded-3xl`), sheets 28, buttons/chips/dock button = pill or 22.

## Type

- **Unbounded** (500–900): titles and every numeral. A wide face, so
  `DisplayText` renders sizes at 82% (`WIDTH_COMPENSATION`); pass *design*
  sizes. Its stadium-shaped "O" rhymes with the ZYRON wordmark.
- **Figtree** (400–900): everything else. Buttons and chips use Figtree bold,
  never Unbounded (too wide for Spanish labels).

## Building blocks

| Component | File | Role |
| --- | --- | --- |
| `Field` | `ui/field.tsx` | The cobalt field (rounded bottom, optional watermark) |
| `FeatureCard tone="cobalt" mark` | `ui/card.tsx` | A cobalt panel for a featured object |
| `ScreenTitle` | `ui/screen-title.tsx` | Type-led tab header, no panel |
| `Section` | `ui/section.tsx` | Flush block with a hairline above |
| `PhotoTile` | `ui/photo-tile.tsx` | The photo treatment: cobalt multiply + scrim |
| `PlateBar` | `ui/plate-bar.tsx` | One capsule split into macro plates |
| `Sheet` / `SheetRow` | `ui/sheet.tsx` | Bottom sheet shared by quick actions and the account menu |
| `ChevronStack` / `Peak` / `Watermark` | `ui/chevrons.tsx` | Chevron graphics from the logo geometry |
| `TopTabs` / `QuickActionButton` | `components/main-nav.tsx` | Top section strip with a sliding chevron peak + account avatar; floating chevron quick-action button |
| `WeekStrip` | `components/week-strip.tsx` | Mon–Sun, done / today / planned / rest |
| `BodyMap` | `components/body-map/body-map.tsx` | Front and back muscle figures with six tappable regions |

`Button` variants: `primary` (cobalt), `secondary` (outline), `ghost`,
`destructive`, `inverse` (white pill, for use on cobalt) and `ai` (violet).

## Navigation

There is no bottom bar. The four sections (Inicio, Entrena, Comidas,
Progreso) live in a strip across the top, with a small chevron peak that
slides under the active one and the account avatar at the right end (it opens
profile, settings and sign out from any section). On Home the strip is cobalt
and runs into the cobalt field; elsewhere it sits on the canvas with a
hairline under it.

The brand chevron floats bottom-right as the one "do something now" button:
it opens quick actions (start the next session, log a meal, log weight). It
lifts above a running rest timer and steps aside for the keyboard.

Both exist only on the four section roots (`TopTabs` hides itself on any
deeper route, and so does the button). The strip is in the layout flow above
the screens, not over them, so scroll views and pull-to-refresh start below it
and screens need no top offset. Section roots draw their own big title with
`ScreenTitle`, inside the scroll content, so only the strip stays pinned.

Pushed screens (routine, workout, forms, settings, history) own the whole
screen. Their sticky bottom bars add `BOTTOM_CLEARANCE + insets.bottom`;
scrollable content on the roots uses a flat `pb-28` to clear the floating
button. The tab order and labels live in `SECTIONS` in `main-nav.tsx`; the
strip must stay narrow enough for Spanish labels at 360px wide.

## Food-label layout

Everything about food shares one grammar: a heavy 3px ink rule opens each
block, the block's name sits under it in Unbounded, and rows are flush and
hairline-separated with a quiet camera row to add or log. The rule's weight
marks where one block ends and the next begins, so nothing is boxed.

- **Diary** (`diary-slot.tsx`): one block per meal slot.
- **Coach nutrition plan** (`nutrition/nutrition-plan-view.tsx`): one block per
  prescribed slot, each rotation option as its own run of foods. A slot that
  does not apply today shows its substitution note in an amber panel instead of
  disappearing. The target at the top is the diary's summary shape: the kcal
  range big, a `PlateBar` showing the day's macro split from the middle of each
  range, then the ranges. A fixed-length plan shows "Semana 3 de 8".
- **Coach supplement stack** (`nutrition/supplement-stack-view.tsx`): one block
  per tier (base, conditional, optional) with the dose as the big number, then
  the derived timing table.
- **AI plan builder** (`app/(tabs)/meals/ai-plan.tsx`, see
  `docs/AI-NUTRITION-PLAN.md`): a client's own plan. Violet is the AI family and
  shows up here and nowhere else: the "IA" chip that replaces the cobalt "Coach"
  chip, the draft banner and the generate button. The commit action (Save plan)
  stays cobalt, and the preview is the real plan view, so what you review is
  what you get. With no plan, the Plan pane is the invitation to make one,
  laid out like the plans it leads to.

## Muscle map

`BodyMap` draws the front and back figures from traced artwork
(`components/body-map/shapes.ts`), colored from the theme, so it follows light
and dark. It has exactly six regions (chest, back, shoulders, arms, core,
legs), the same groups as the AI routine focus options (`RoutineFocusKey`) and
the Progress muscle data (`MuscleGroup`), so a tap on the map means what the AI
generator and the Progress numbers already understand. The catalog only tags
exercises by body part, so there is no finer region than these.

- **AI routines:** the generate sheet (`ai-plan-card.tsx`) uses it as the focus
  picker. Tapping a muscle toggles its focus; "Mixto" lights the whole body
  softly. The chips under it are the accessible version of the same choice.
- **Progress:** `muscles-card.tsx` shows the last 14 or 30 days as a heat map
  (cobalt ramp, deeper = more sets), amber for under-trained groups, neutral for
  untrained ones. Tap a muscle for its sets.
- **Taps:** the SVG takes no touches. One press target sits over each figure
  and `hit-test.ts` finds the region from the traced outlines, preferring the
  nearest muscle within a small slop, so thin muscles are easy to hit.
- **Regenerating:** `shapes.ts` is generated, never hand-edited. Run
  `python scripts/body-map/trace-body-map.py` (needs numpy and
  opencv-python-headless). It reads `scripts/body-map/source.png`, and the
  `REGIONS` table in the script maps traced shape ids to regions; `--debug`
  writes a numbered overlay for relabeling if the artwork changes.

## Photography

Routine photos are shot under teal neon, which fights the brand. `PhotoTile`
multiplies every photo with Zyron Blue (`mixBlendMode: "multiply"`) and lays a
dark scrim under text. Use `PhotoTile` for any routine photo so it stays on
brand. New photos: dark scenes work best; bright ones will read heavy.

## Changing it

To retune the palette, edit all four token files together. Check contrast:
white on `#1A56F0` is 5.8:1; `#6C97FF` on `#050506` is 6.2:1.
