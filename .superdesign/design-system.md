# ZYRON — Design System ("Más allá de ti.")

Source of truth for every Superdesign draft of the ZYRON mobile app. Derived from the six
approved reference mockups (Inicio, Rutina, Ejercicio, Progreso, Nutrición, Perfil) and the
ZYRON brand assets in `assets/brand/`. This is a deliberate break from the previous looks
(Habbito cyan/slate floating dock, Dojo red/skew poster). **Dark only.**

## 1. Product context

ZYRON is a coaching + self-training fitness app (iOS/Android/web PWA, Expo + React Native).
Clients follow coach-assigned or self-built routines, log workouts with rest timers, track
meals/macros/water against a calculated daily target, follow nutrition + supplement plans,
see progress (weight, training compliance, strength, muscles worked, history) and manage
their profile/membership. AI features exist (AI routine/nutrition plans, photo meal logging,
weekly insight). UI copy is **Spanish** (es) with an English locale; design in Spanish.

JTBD: "Tell me what to train today, guide me through it, and show me I'm progressing."

Primary navigation — bottom tab bar, 5 tabs, in this order:
Inicio (home) · Rutinas (routines) · Nutrición (meals) · Progreso (progress) · Perfil (profile).
Settings is reached from Profile (gear icon), not a tab.

Key screens: Home dashboard · Routines list · Routine detail (warm-up + exercise list + start) ·
Active workout / exercise detail (technique, sets/reps/rest, muscles worked, mark complete) ·
Nutrition (Resumen / Plan / Alimentos segments; calorie ring + macros; meals list) ·
Progress (Resumen / Medidas / Fotos segments; weekly stat tiles; weight chart) ·
Profile (avatar, handle, motto chip, stats row, account menu, sign out).

## 2. Personality

Disciplined, premium, focused. Athletic but calm — think a night-mode iOS app from a
serious training brand. Pure black canvas, quiet graphite cards, ONE electric ZYRON blue
for action and progress. Photography of real athletes in dark gym light. No gradients on
UI chrome, no neon glow, no skew, no poster type, no red brand color.

## 3. Color tokens (dark only)

| Token | Hex | Use |
|---|---|---|
| `canvas` | `#000000` | Screen background, tab bar background, status bar area |
| `surface` | `#0C0D0F` | Cards, grouped lists, stat tiles, segmented-control track |
| `surface-raised` | `#141518` | Pressed rows, inputs, inner tiles inside cards, chart tooltip |
| `hairline` | `#1C1D21` | 1px card border + row dividers inside grouped cards |
| `hairline-strong` | `#2A2C31` | Progress-bar/ring track, chart gridlines, inactive dots |
| `text-primary` | `#F5F6F7` | Titles, numbers, row titles |
| `text-secondary` | `#9A9DA3` | Subtitles, meta ("40-45 min • Intermedio"), captions |
| `text-tertiary` | `#85888E` | Units ("/ 2,000 kcal"), axis labels, inactive tab label + icon (lifted from mockup #6B6E74 for 4.5:1 contrast) |
| `section-label` | `#A3A6AB` | UPPERCASE section headings |
| `blue` (primary fill) | `#0743CF` | Primary buttons, active segment, progress-bar fill, active-dot fill |
| `blue-bright` | `#1A56F0` | ZYRON brand blue: logo mark, icons on dark, chart lines, ring arc (non-text only: 3.4:1 on black) |
| `blue-text` | `#3B7BFF` | Text links on black ("Ver más", "Editar meta"), motto chip text, active tab icon + label |
| `blue-soft` | `rgba(26,86,240,0.14)` | Motto chip bg, icon chip bg, selected tint |
| `sky` | `#32A0EC` | Secondary data: protein macro, muscles-worked highlight, second ring segment |
| `amber` | `#F5B72A` | Carbs macro, warnings |
| `coral` | `#DC6154` | Fat macro, destructive actions (Cerrar sesión icon may stay neutral) |
| `success` | `#2FBF71` | On-target / completed states (sparingly) |
| `ai-violet` | `#8E7BF0` | Reserved ONLY for AI features (AI plan, AI insight, photo log) |

Rules: blue = action / progress / active. Sky/amber/coral = data series only. Never use
blue as a large decorative background. Text on blue fills is always `#FFFFFF`.
Contrast: `#1A56F0` text on black is too weak for small text — use `blue-text` for links.

## 4. Typography

Single family: **Inter** (system-like neo-grotesk, matches SF Pro in the mockups).
Load weights 400/500/600/700. Numerals use `font-variant-numeric: tabular-nums`.

| Role | Size / line | Weight | Notes |
|---|---|---|---|
| Screen title ("Progreso", "Nutrición", "Full Body en Casa") | 26/32 | 700 | tracking -0.02em, text-primary |
| Greeting ("Hola, José. 👋") | 26/32 | 700 | one emoji allowed in greeting only |
| Card title ("Full Body en Casa", "Reto ZYRON 30 Días") | 17/22 | 600 | |
| Big metric ("1,250", "75.4 kg", "24") | 24/28 | 700 | tabular-nums |
| Ring center metric ("1,850") | 32/36 | 700 | |
| Body / row title | 15/20 | 500 | |
| Row subtitle / meta | 13/18 | 400 | text-secondary |
| Section label ("TU RUTINA DE HOY") | 13/16 | 500 | UPPERCASE, tracking 0.04em, section-label color |
| Tile label ("CALORÍAS") | 11/14 | 600 | UPPERCASE, tracking 0.06em, text-secondary, with 14px blue icon |
| Tab label | 11/13 | 500 | |
| Button | 16/20 | 600 | |

## 5. Shape, spacing, elevation

- Spacing scale (px): 4, 8, 12, 16, 20, 24, 32. Screen horizontal padding **20**.
  Gap between cards 12; between sections 24–28; section label → card 10.
- Radii: cards & grouped lists **14**; stat tiles 14; hero image cards 16; primary button **12**;
  segmented control track 12 / active segment 10; thumbnails 10; chips/pills 8; avatar full circle.
- Borders: every card has a 1px `hairline` border. No drop shadows anywhere (flat on black).
- Image cards: photo fills card, bottom-to-top black gradient scrim (0 → 85%) for legible text.

## 6. Components

- **Header / brand bar**: ZYRON horizontal lockup (chevron mark + ZYRON wordmark + "MÁS ALLÁ DE TI."
  tagline, from the supplied Brand Asset — never redraw it) at ~120×28. Home: logo left, bell icon +
  40px circular avatar right. Detail screens: chevron-left back button left, logo centered.
  Profile: logo centered, gear icon right. Tab screens with a title: logo centered top, then title.
- **Bottom tab bar** (flush, NOT floating): full width, `canvas` black, 1px top `hairline`,
  height 64 + safe area. 5 items, 22px lucide outline icon over label. Active = `blue-text` (#3B7BFF) icon + label;
  inactive = `text-tertiary`. No pill, no dot, no blur.
- **Stat tile** (row of 3): surface card, label row (14px blue icon + UPPERCASE tile label),
  big metric, small unit line in text-tertiary.
- **Section header**: UPPERCASE section label left, optional `blue-text` link right ("Ver más").
- **Hero routine card**: 16 radius image card, title + meta top-left over the photo, a small
  circular play badge, full-width primary button inside the bottom of the card.
- **Primary button**: `blue` fill, white 16/600 label, 12 radius, height 52, optional leading
  icon (play / check-circle). Full-width sticky CTA at bottom of detail screens (above safe area).
- **Secondary button**: `surface-raised` fill, 1px hairline, text-primary label.
- **Progress bar**: 8px track `hairline-strong`, `blue` fill, rounded ends, % label right.
- **Grouped list**: surface card, rows 56–64px, 1px hairline dividers inset 16, leading 20px
  outline icon (text-secondary) or 44px rounded thumbnail, trailing chevron-right text-tertiary
  or trailing value ("520 kcal").
- **Exercise row**: 64×64 rounded thumbnail (athlete photo), index number (17/600), name,
  "4 series x 15 reps", "Descanso: 60 seg" in text-secondary.
- **Segmented control**: `surface` track with hairline border, equal segments, active segment =
  `blue` fill + white text, inactive = text-secondary.
- **Spec table** (Series / Repeticiones / Descanso): surface card, rows with blue outline icon +
  label left, big value right, hairline dividers.
- **Calorie ring**: 160px, 12px stroke, `hairline-strong` track, segments in blue-bright / sky /
  coral matching the macro legend; center metric + "/ 2,400 kcal". Legend: colored dot + name +
  "142 / 180g".
- **Charts**: line in `blue-bright` 2px with small dots; bar sparkline bars `blue`; gridlines
  `hairline-strong`; axis labels text-tertiary 11px; value tooltip = surface-raised card.
- **Dot indicators** (training days): 12px circles, blue = done, hairline-strong = pending.
  Water: droplet icons, blue = done.
- **Chip / motto pill**: `blue-soft` bg, `blue-text` text, 8 radius, 13/500.
- **Profile stats row**: one surface card split into 3 columns by vertical hairlines; label
  text-secondary 13, value 24/700.
- **Muscles worked**: front + back body outline illustrations in hairline-strong strokes with
  worked muscles filled `sky`/`blue-bright`.

Icons: lucide-style, 1.75 stroke, outline in lists/specs; filled style in the tab bar.

## 7. Motion

Subtle and fast: 150–220ms ease-out. Press = scale 0.98 + surface-raised. Progress bars /
rings animate from 0 on mount (600ms). Tab switch: cross-fade. No bounce, no parallax.

## 8. Hard rules for every draft

- Mobile viewport (390 wide). Dark only. Canvas pure black `#000000`.
- Use ONLY the colors, Inter font, radii and components defined here. No other fonts, no
  gradients on UI chrome, no glow, no glassmorphism, no floating dock, no skew, no red brand.
- Always use the exact supplied ZYRON logo Brand Asset in every logo position — never initials,
  emoji, a generic icon, an invented SVG, or text alone.
- Keep every feature/section that the real screen has; restyle it into these components.
- Spanish copy.
