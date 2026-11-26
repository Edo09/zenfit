# ZYRON — Theme & Design Tokens

# Part 1 — Compact token summary

**Source of truth:** `src/global.css` (`--hb-*` CSS vars: light in `:root`, dark in `@media (prefers-color-scheme: dark)`, exposed as Tailwind v4 utilities through `@theme inline` var() chains). Mirrored for JS in `src/theme/colors.ts` (`useColors()`), for web explicit-toggle in `src/theme/theme-overrides.css` (`:root.light` / `:root.dark`), and as gluestack RGB triplets in `components/ui/gluestack-ui-provider/config.ts`. Theme mode: default **dark on native**, "system" on web; user toggles in Settings (`src/theme/theme-mode.ts`, `src/theme/theme-store.ts`).

Naming quirk (kept from an older dark-only era): **`brand-dark` = CANVAS** (page background) and **`brand-light` = INK** in BOTH schemes.

Palette character ("Habbito" system, rebranded ZYRON): cool-slate canvas, white/charcoal cards with 1px hairlines, one electric **cyan** accent used as a FILL, periwinkle for data/info/protein, **violet reserved for AI**, dark gradient "feature" cards as the one loud surface per screen, warm coral error (never pure red). The ZYRON logo blue `#1A56F0` is for brand lines only, not UI.

## Color tokens (utility = `bg-*/text-*/border-*` name)

| Token (utility) | Light | Dark | Role |
|---|---|---|---|
| `brand-dark` | `#f4f5f7` | `#101317` | **Canvas** / page background |
| `brand-light` | `#12151a` | `#f2f4f7` | **Ink** (also active segmented-control fill) |
| `surface` | `#ffffff` | `#1a1e24` | Cards, inputs, dock |
| `surface-elevated` | `#ebedf1` | `#242a32` | Sunken insets, tracks, icon tiles |
| `surface-sunken` | `#f7f8fa` | `#20242b` | Subtle tiles (diary rows) |
| `content-primary` | `#12151a` | `#f2f4f7` | Primary text |
| `content-secondary` | `#565c66` | `#a9b0ba` | Secondary text |
| `content-tertiary` | `#6b727d` | `#8b929d` | Captions |
| `content-muted` | `#9aa1ac` | `#6d7480` | Placeholders, inactive icons |
| `border` | `#e3e6ea` | `#262b33` | Hairlines |
| `border-strong` | `#d2d7de` | `#333944` | Dashed empty states, secondary button border |
| `brand-primary` | `#22d3ee` | `#3ee0f0` | **Volt cyan FILL** — CTA, FAB, active dot, progress |
| `brand-primary-dark` | `#0e7490` | `#3ee0f0` | Cyan as TEXT/icon (links, "See all") |
| `brand-primary-light` | `#67e8f9` | `#7cebf7` | Light cyan |
| `brand-primary-soft` | `#defafb` | `#123338` | Selected-state tint, soft chips |
| `on-accent` | `#0e1a1c` | `#0a1517` | Text/icons ON cyan (never white) |
| `brand-secondary` | `#4e6bf0` | `#7a93ff` | Periwinkle — info, links, protein |
| `brand-secondary-light` / `-dark` | `#7a93ff` / `#3350d8` | `#93a8ff` / `#5a76e6` | |
| `brand-accent` | `#8e7bf0` | `#a594ff` | **Violet — AI features only** |
| `brand-accent-soft` | `#eeeafb` | `#2a2540` | AI card / chip bg |
| `brand-accent-border` | `rgba(142,123,240,.35)` | `rgba(165,148,255,.35)` | AI card border |
| `brand-blue` | `#1A56F0` | `#4b7bff` | ZYRON logo blue (brand lines, Orbitron tagline) |
| `hero-from` → `hero-to` | `#1b2027` → `#0b0e12` | `#1a1f26` → `#080a0e` | Dark FeatureCard vertical gradient (dark in both schemes) |
| `on-hero` | `#f2f4f7` | `#f2f4f7` | Text on hero |
| `on-hero-dim` | `rgba(242,244,247,.58)` | same | Dim text on hero |
| `hero-track` | `rgba(242,244,247,.10)` | same | Tracks/dividers on hero |
| `success` / `-soft` | `#2e9f66` / `rgba(46,159,102,.12)` | `#37c07e` / `rgba(55,192,126,.15)` | |
| `error` / `-soft` | `#e1553c` / `rgba(225,85,60,.10)` | `#f26b52` / `rgba(242,107,82,.15)` | Warm coral |
| `warning` / `-soft` | `#d6971f` / `rgba(214,151,31,.12)` | `#e7ae3f` / `rgba(231,174,63,.15)` | Amber (offline, imbalance) |
| `info` / `-soft` | `#4e6bf0` / `rgba(78,107,240,.10)` | `#7a93ff` / `rgba(122,147,255,.16)` | |
| `badge-breakfast` | `#e39a2e` | `#eeaa4a` | Meal-type colors (+ `-soft` at 12%/15%) |
| `badge-lunch` | `#2e9f66` | `#37c07e` | |
| `badge-dinner` | `#8e7bf0` | `#a594ff` | |
| `badge-snack` | `#ec6a88` | `#f284a0` | |

TS-only (`useColors()`): `macroProtein` `#4e6bf0`/`#7a93ff`, `macroCarbs` `#e39a2e`/`#eeaa4a`, `macroFat` `#ec6a88`/`#f284a0`; `webGutter` `#e7e9ed`/`#070909` (page behind the 480px web column); `headerGradFrom/To` `#ffffff→#f4f5f7` / `#1a1e24→#101317`; `white #ffffff`.

gluestack semantic triplets (`--primary`, `--card`, `--background`, `--muted`, `--foreground`, `--destructive`, ...) map onto the same palette (primary = cyan, background = canvas, card = surface, muted = surface-elevated).

Fixed/brand (not themed): ZYRON blue `#1A56F0`, ZYRON blue deep `#0B3FD4` (`src/components/brand-mark.tsx`). Image scrims use `#0b0e12` at 0→92% opacity; translucent hero buttons `rgba(11,14,18,.55)` + `rgba(242,244,247,.22)` border. Splash/app icon background `#000000`.

## Typography

Fonts (Expo Google Fonts, loaded in `app/_layout.tsx`, bundled via `expo-font` plugin in `app.json`). Each weight is its own family name on native, so weight utilities are remapped to faces in `global.css`:

| Face | Weights loaded | Class | Where used |
|---|---|---|---|
| **Hanken Grotesk** | 400, 500, 600, 700, 800, 900 | default `font-app` (400) injected by `src/tw` Text/TextInput; `font-normal/medium/semibold/bold/extrabold/black` | All body, labels, buttons (sm), chips, captions, tab labels |
| **Schibsted Grotesk** | 600, 700, 800 | `font-display-semibold`, `font-display` (700), `font-display-extrabold`; via `DisplayText` | Screen titles, card titles, section headers, md/lg button labels, segmented control, and **every numeral** (kcal, timers, stats) |
| **Orbitron** | 500 | `font-brand` | Brand tagline only (Login screen, ZYRON blue, 22px) |

Display scale in use (`DisplayText size`): 52 (Home kcal hero, extrabold), 33 (active-workout exercise name, extrabold), 29 (routine hero title), 27 (tab screen titles), 26 (modal/onboarding titles), 25 (carousel title), 24 (stat values, auth title), 22 (sub-hero titles, stat tiles), 20, 19 (section headers, dialog titles), 18, **17 (card titles — most common)**, 16 (exercise/list row names), 15, 13 (small numerals). Tracking auto: −0.01em <22px, −0.02em 22–31px, −0.03em ≥32px; line-height 1.18× (1.04× at ≥32). Mixed case only — never all-caps headlines.

Body scale (Tailwind): `text-2xs` 10px (custom), `text-xs` 12, `text-sm` 14, `text-base` 16, `text-lg` 18, `text-xl` 20; arbitrary `text-[13px]`, `text-[11px]`, `text-[10px]`, `text-[12.5px]`, `text-[11.5px]`, `text-[15px]`; dock labels 9.5px bold, +0.2 tracking. `CapsLabel`: 9–10px Hanken 700 uppercase, 0.14em tracking, `content-tertiary` (or `on-hero-dim` on dark cards). Numerals use `fontVariant: tabular-nums`.

## Radii

Tailwind v4 defaults: `rounded-xl` 12px (select triggers, small rows), `rounded-2xl` 16px (inputs, md/lg buttons, list rows, icon tiles, toast), `rounded-3xl` 24px (**Card / FeatureCard**, dialogs, empty states, carousel cards, bottom sheet top), `rounded-full` (chips, badges/pills, segmented control, sm buttons, FAB, avatar, icon buttons, progress bars, ring). Custom: floating dock 26px, routine thumb 16px, diary photo 14px, carousel card 216px tall.

## Spacing & layout

4px Tailwind base. Screen gutter **20px** (`px-5`); `Screen` default content `py-6 gap-5`; card stacks `gap-3` (12); Home section spacing `pt-7` (28); Card padding `p-5` (20), compact rows `p-3.5`/`p-4`/`px-4 py-3.5`. Header: safe-area top + 14, bottom 12. Floating dock: inset 16 left/right, bottom 14 + safe-area, height 66. Bottom clearance: scroll content `pb-28` (112); sticky footers/FAB use `DOCK_CLEARANCE` 96 + safe-area. Common sizes: icon tiles 36–40px (`h-9 w-9`, `h-10 w-10`), round buttons 40–44px, FAB height 56 (`h-14`), routine hero 260px.

## Shadows / elevation

Cards are **flat** (1px `border` hairline, no shadow). Shadows exist only on:
- Floating dock: `#000`, offset (0,14), opacity 0.16, radius 26, elevation 14.
- Primary Button cyan glow: `brand-primary`, offset (0,8), opacity 0.45, radius 16, elevation 6.
- FAB cyan glow: `brand-primary`, offset (0,10), opacity 0.5, radius 20, elevation 10.
`tailwind.config.js` defines `hard-1..5` / `soft-1..4` box-shadows (gluestack defaults) — unused by app screens.

## Breakpoints

None in use — phone-first. On web the entire app renders as a centered **480px** column (`WEB_MAX_WIDTH`, `src/theme/layout.ts`) with 1px side borders on `webGutter`. No `sm:/md:/lg:` utilities appear in app code.

## Iconography & motion

lucide-react-native only (`src/components/ui/icon.tsx` registry), 1.9 stroke, rounded caps; only `play` is ever filled. Motion: 150/250/400ms, cubic ease-out, entrances fade + rise 12px, list stagger 40ms (first 6), press scale 0.97 (`src/lib/motion.tsx`), haptics on selection.

## Config notes

- Tailwind **v4** via `@tailwindcss/postcss`; `src/global.css` imports `tailwindcss/theme.css`, `preflight.css`, `utilities.css`. `src/global.css` is the app stylesheet (imported in `app/_layout.tsx`); on web `src/theme/theme-overrides.css` is added via `theme-overrides.web.ts` (imported by `theme-mode.ts`).
- `tailwind.config.js` is a **legacy gluestack v3-style config** (not referenced by any `@config` directive) — effectively inert under Tailwind v4; kept for gluestack tooling. Root `globals.css` (`@import "tailwindcss";`) is likewise not imported by the app.
- NativeWind 5 preview + react-native-css: `metro.config.js` `withNativewind(..., { inlineVariables: false, globalClassNamePolyfill: true })`. Opacity modifiers like `bg-black/60` are not reliable — the code uses inline rgba instead.

## Historical context (not the live theme)

`app_redesign/design_handoff_habbito/` holds an earlier design handoff ("Habbito — Full Rebrand & Redesign": HTML prototype `prototype/Habbito.dc.html`, starters for colors/tokens/floating dock). It specified a warm-neutral canvas with an electric-**lime** accent; the shipped theme kept its structure (token names, floating dock, Schibsted + Hanken, lucide) but uses the cyan palette above and was later rebranded to ZYRON. Treat it as history only. (The onboarding header still renders the text "habbito" — a leftover.)

---

# Part 2 — Raw source dumps

## `src/global.css` (339 lines)

```css
@import "tailwindcss/theme.css" layer(theme);
@import "tailwindcss/preflight.css" layer(base);
@import "tailwindcss/utilities.css";

/* Theme architecture (light/dark):
   - Raw values live in :root as --hb-* vars (light) with a
     prefers-color-scheme override block (dark). react-native-css evaluates
     that media query against RN Appearance, so Appearance.setColorScheme()
     (or the OS setting) switches every token at runtime.
   - Utilities are generated via @theme inline var() chains — tokens must
     NOT be plain @theme literals or the compiler inlines them statically
     and they stop switching.
   - -soft tokens stay explicit per scheme (opacity modifiers unverified in
     react-native-css).
   Keep values in sync with src/theme/colors.ts (TS mirror) and
   components/ui/gluestack-ui-provider/config.ts (web palette).

   HABBITO — cool-slate canvas, one electric-cyan accent, near-black ink.
   brand-primary is a cyan FILL: anything on it takes brand-light (ink), not
   white. As a foreground on light surfaces use brand-primary-dark
   (cyan-deep) — raw cyan is illegible as text there. */
@layer theme {
  :root {
    /* Brand — cyan accent / periwinkle data / violet AI. Token names kept
       from the dark era so screens didn't need touching: brand-dark is the
       CANVAS color, brand-light the INK color, in both schemes. */
    --hb-brand-primary: #22d3ee;
    --hb-brand-secondary: #4e6bf0;
    /* ZYRON blue — the logo color, for brand lines only. Lifted in the
       dark block: #1A56F0 on the dark canvas is only 3.2:1. */
    --hb-brand-blue: #1A56F0;
    /* Violet — reserved exclusively for AI features. */
    --hb-brand-accent: #8e7bf0;
    --hb-brand-accent-soft: #eeeafb;
    --hb-brand-accent-border: rgba(142, 123, 240, 0.35);
    /* Cyan-soft: selected-state tints and soft chips */
    --hb-brand-primary-soft: #defafb;
    --hb-brand-dark: #f4f5f7;
    --hb-brand-light: #12151a;
    /* cyan-ink: text/icons ON a cyan fill. Dark in BOTH schemes —
       brand-light flips with the scheme and would go near-white here. */
    --hb-on-accent: #0e1a1c;
    --hb-brand-primary-light: #67e8f9;
    --hb-brand-primary-dark: #0e7490;
    --hb-brand-secondary-light: #7a93ff;
    --hb-brand-secondary-dark: #3350d8;

    /* Surfaces (light: white cards on cool slate) */
    --hb-surface: #ffffff;
    --hb-surface-elevated: #ebedf1;
    --hb-surface-sunken: #f7f8fa;

    /* Text hierarchy */
    --hb-content-primary: #12151a;
    --hb-content-secondary: #565c66;
    --hb-content-tertiary: #6b727d;
    --hb-content-muted: #9aa1ac;

    /* Borders */
    --hb-border: #e3e6ea;
    --hb-border-strong: #d2d7de;

    /* Dark "feature" cards — energy budget, active workout, membership */
    --hb-hero-from: #1b2027;
    --hb-hero-to: #0b0e12;
    --hb-on-hero: #f2f4f7;
    --hb-on-hero-dim: rgba(242, 244, 247, 0.58);
    --hb-hero-track: rgba(242, 244, 247, 0.1);

    /* Feedback (error is a warm coral, never a pure red) */
    --hb-success: #2e9f66;
    --hb-success-soft: rgba(46, 159, 102, 0.12);
    --hb-error: #e1553c;
    --hb-error-soft: rgba(225, 85, 60, 0.1);
    --hb-warning: #d6971f;
    --hb-warning-soft: rgba(214, 151, 31, 0.12);
    --hb-info: #4e6bf0;
    --hb-info-soft: rgba(78, 107, 240, 0.1);

    /* Meal-type badges */
    --hb-badge-breakfast: #e39a2e;
    --hb-badge-breakfast-soft: rgba(227, 154, 46, 0.12);
    --hb-badge-lunch: #2e9f66;
    --hb-badge-lunch-soft: rgba(46, 159, 102, 0.12);
    --hb-badge-dinner: #8e7bf0;
    --hb-badge-dinner-soft: rgba(142, 123, 240, 0.12);
    --hb-badge-snack: #ec6a88;
    --hb-badge-snack-soft: rgba(236, 106, 136, 0.12);

    /* gluestack-ui v5 semantic tokens (RGB triplets).
       Kept in sync with gluestack-ui-provider/config.ts */
    --primary: 34 211 238;
    --primary-foreground: 14 26 28;
    --card: 255 255 255;
    --secondary: 78 107 240;
    --secondary-foreground: 255 255 255;
    --background: 244 245 247;
    --popover: 255 255 255;
    --popover-foreground: 18 21 26;
    --muted: 235 237 241;
    --muted-foreground: 107 114 125;
    --destructive: 225 85 60;
    --foreground: 18 21 26;
    --input: 235 237 241;
    --ring: 210 215 222;
    --accent: 235 237 241;
    --accent-foreground: 18 21 26;
  }
}

/* Dark scheme — follows RN Appearance (in-app toggle or OS setting).
   Canvas is a cool charcoal; accent semantics are identical across
   themes. */
@media (prefers-color-scheme: dark) {
  :root {
    --hb-brand-primary: #3ee0f0;
    --hb-brand-secondary: #7a93ff;
    --hb-brand-blue: #4b7bff;
    --hb-brand-accent: #a594ff;
    --hb-brand-accent-soft: #2a2540;
    --hb-brand-accent-border: rgba(165, 148, 255, 0.35);
    --hb-brand-primary-soft: #123338;
    --hb-brand-dark: #101317;
    --hb-brand-light: #f2f4f7;
    --hb-on-accent: #0a1517;
    --hb-brand-primary-light: #7cebf7;
    /* Bright cyan reads as-is on dark — same value as the fill */
    --hb-brand-primary-dark: #3ee0f0;
    --hb-brand-secondary-light: #93a8ff;
    --hb-brand-secondary-dark: #5a76e6;

    --hb-surface: #1a1e24;
    --hb-surface-elevated: #242a32;
    --hb-surface-sunken: #20242b;

    --hb-content-primary: #f2f4f7;
    --hb-content-secondary: #a9b0ba;
    --hb-content-tertiary: #8b929d;
    --hb-content-muted: #6d7480;

    --hb-border: #262b33;
    --hb-border-strong: #333944;

    --hb-hero-from: #1a1f26;
    --hb-hero-to: #080a0e;
    --hb-on-hero: #f2f4f7;
    --hb-on-hero-dim: rgba(242, 244, 247, 0.58);
    --hb-hero-track: rgba(242, 244, 247, 0.1);

    --hb-success: #37c07e;
    --hb-success-soft: rgba(55, 192, 126, 0.15);
    --hb-error: #f26b52;
    --hb-error-soft: rgba(242, 107, 82, 0.15);
    --hb-warning: #e7ae3f;
    --hb-warning-soft: rgba(231, 174, 63, 0.15);
    --hb-info: #7a93ff;
    --hb-info-soft: rgba(122, 147, 255, 0.16);

    --hb-badge-breakfast: #eeaa4a;
    --hb-badge-breakfast-soft: rgba(238, 170, 74, 0.15);
    --hb-badge-lunch: #37c07e;
    --hb-badge-lunch-soft: rgba(55, 192, 126, 0.15);
    --hb-badge-dinner: #a594ff;
    --hb-badge-dinner-soft: rgba(165, 148, 255, 0.15);
    --hb-badge-snack: #f284a0;
    --hb-badge-snack-soft: rgba(242, 132, 160, 0.15);

    --primary: 62 224 240;
    --primary-foreground: 10 21 23;
    --card: 26 30 36;
    --secondary: 122 147 255;
    --secondary-foreground: 243 241 234;
    --background: 16 19 23;
    --popover: 26 30 36;
    --popover-foreground: 242 244 247;
    --muted: 36 42 50;
    --muted-foreground: 139 146 157;
    --destructive: 242 107 82;
    --foreground: 242 244 247;
    --input: 36 42 50;
    --ring: 51 57 68;
    --accent: 36 42 50;
    --accent-foreground: 242 244 247;
  }
}

/* Utility-facing tokens — var() chains keep them runtime-switchable */
@theme inline {
  --color-brand-primary: var(--hb-brand-primary);
  --color-brand-secondary: var(--hb-brand-secondary);
  --color-brand-blue: var(--hb-brand-blue);
  --color-brand-accent: var(--hb-brand-accent);
  --color-brand-accent-soft: var(--hb-brand-accent-soft);
  --color-brand-accent-border: var(--hb-brand-accent-border);
  --color-brand-primary-soft: var(--hb-brand-primary-soft);
  --color-brand-dark: var(--hb-brand-dark);
  --color-brand-light: var(--hb-brand-light);
  --color-on-accent: var(--hb-on-accent);
  --color-brand-primary-light: var(--hb-brand-primary-light);
  --color-brand-primary-dark: var(--hb-brand-primary-dark);
  --color-brand-secondary-light: var(--hb-brand-secondary-light);
  --color-brand-secondary-dark: var(--hb-brand-secondary-dark);
  --color-surface: var(--hb-surface);
  --color-surface-elevated: var(--hb-surface-elevated);
  --color-surface-sunken: var(--hb-surface-sunken);
  --color-content-primary: var(--hb-content-primary);
  --color-content-secondary: var(--hb-content-secondary);
  --color-content-tertiary: var(--hb-content-tertiary);
  --color-content-muted: var(--hb-content-muted);
  --color-border: var(--hb-border);
  --color-border-strong: var(--hb-border-strong);
  --color-hero-from: var(--hb-hero-from);
  --color-hero-to: var(--hb-hero-to);
  --color-on-hero: var(--hb-on-hero);
  --color-on-hero-dim: var(--hb-on-hero-dim);
  --color-hero-track: var(--hb-hero-track);
  --color-success: var(--hb-success);
  --color-success-soft: var(--hb-success-soft);
  --color-error: var(--hb-error);
  --color-error-soft: var(--hb-error-soft);
  --color-warning: var(--hb-warning);
  --color-warning-soft: var(--hb-warning-soft);
  --color-info: var(--hb-info);
  --color-info-soft: var(--hb-info-soft);
  --color-badge-breakfast: var(--hb-badge-breakfast);
  --color-badge-breakfast-soft: var(--hb-badge-breakfast-soft);
  --color-badge-lunch: var(--hb-badge-lunch);
  --color-badge-lunch-soft: var(--hb-badge-lunch-soft);
  --color-badge-dinner: var(--hb-badge-dinner);
  --color-badge-dinner-soft: var(--hb-badge-dinner-soft);
  --color-badge-snack: var(--hb-badge-snack);
  --color-badge-snack-soft: var(--hb-badge-snack-soft);
  --color-primary: rgb(var(--primary));
  --color-primary-foreground: rgb(var(--primary-foreground));
  --color-card: rgb(var(--card));
  --color-secondary: rgb(var(--secondary));
  --color-secondary-foreground: rgb(var(--secondary-foreground));
  --color-background: rgb(var(--background));
  --color-popover: rgb(var(--popover));
  --color-popover-foreground: rgb(var(--popover-foreground));
  --color-muted: rgb(var(--muted));
  --color-muted-foreground: rgb(var(--muted-foreground));
  --color-destructive: rgb(var(--destructive));
  --color-foreground: rgb(var(--foreground));
  --color-input: rgb(var(--input));
  --color-ring: rgb(var(--ring));
  --color-accent: rgb(var(--accent));
  --color-accent-foreground: rgb(var(--accent-foreground));
}

/* Web fallback: the android/ios media blocks below never match in the
   browser, so without a root definition var(--font-display) resolves to
   nothing. Native overrides via the platform blocks that follow. */
:root {
  --font-mono: monospace;
  --font-rounded: normal;
  --font-serif: serif;
  --font-sans: HankenGrotesk_400Regular;
  /* Display face — screen titles, card titles and ALL numerals */
  --font-display: SchibstedGrotesk_700Bold;
}

/* Platform-specific font families — Hanken Grotesk body / Schibsted display */
@media android {
  :root {
    --font-mono: monospace;
    --font-rounded: normal;
    --font-serif: serif;
    --font-sans: HankenGrotesk_400Regular;
    --font-display: SchibstedGrotesk_700Bold;
  }
}

@media ios {
  :root {
    --font-mono: ui-monospace;
    --font-serif: ui-serif;
    --font-sans: HankenGrotesk_400Regular;
    --font-rounded: ui-rounded;
    --font-display: SchibstedGrotesk_700Bold;
  }
}

/* ---- App typography ----
   RN doesn't inherit font-family, so the src/tw Text/TextInput wrappers
   inject `font-app` as every element's default face. It lives in the base
   layer so any explicit font utility (the display faces, the weight classes
   below) takes precedence over it. */
@layer base {
  .font-app {
    font-family: HankenGrotesk_400Regular;
  }
}

/* expo-google-fonts registers each static weight as its own family name
   (HankenGrotesk_700Bold etc.) — font-weight alone never switches faces on
   native. Pair each Tailwind weight utility with its matching Hanken face.
   Unlayered on purpose: these must win over both .font-app (base layer) and
   the generated font-weight utilities they extend. */
.font-normal {
  font-family: HankenGrotesk_400Regular;
}
.font-medium {
  font-family: HankenGrotesk_500Medium;
}
.font-semibold {
  font-family: HankenGrotesk_600SemiBold;
}
.font-bold {
  font-family: HankenGrotesk_700Bold;
}
.font-extrabold {
  font-family: HankenGrotesk_800ExtraBold;
}
.font-black {
  font-family: HankenGrotesk_900Black;
}

/* Schibsted Grotesk display faces — screen titles, card titles, stat and
   hero numerals. Mixed case (never all-caps headlines); pair with negative
   letter-spacing at large sizes. Literal + unlayered like the weight classes
   above: the var-based `font-display` utility never materializes as a CSS
   rule on web, so it would silently fall back to the system stack there. */
.font-display {
  font-family: SchibstedGrotesk_700Bold;
}
.font-display-semibold {
  font-family: SchibstedGrotesk_600SemiBold;
}
.font-display-extrabold {
  font-family: SchibstedGrotesk_800ExtraBold;
}

/* Orbitron — the ZYRON brand voice. Taglines and brand lines ONLY; it is a
   wide geometric display face and turns to mush in paragraphs or at small
   sizes. Literal + unlayered for the same reason as the display faces. */
.font-brand {
  font-family: Orbitron_500Medium;
}
```

## `src/theme/colors.ts` (127 lines)

```ts
import { useThemeScheme } from "./theme-store";

/**
 * Raw color constants mirroring the CSS tokens in src/global.css.
 * Only for places className can't reach: navigation options,
 * placeholderTextColor, ActivityIndicator/icon/RefreshControl colors.
 * Keep in sync with global.css (:root light block + dark media block).
 *
 * Scheme-aware: components read the palette via useColors(), which follows
 * the effective scheme (RN Appearance, plus the web override — see
 * theme-store.ts). There is deliberately no static `colors` export — every
 * consumer must go through the hook so no site can silently stay light-only.
 *
 * HABBITO palette. Token names kept from the dark era — brandDark is the
 * CANVAS color, brandLight the INK color, in both schemes.
 *
 * Three systemic rules:
 *  1. brandPrimary is VOLT CYAN — a FILL color. Text/icons ON it must be
 *     onAccent (near-black), never white.
 *  2. The fill is too light to read as text on light surfaces. As a
 *     foreground use brandPrimaryDark (cyan-deep); on dark both resolve to
 *     the same bright cyan.
 *  3. brandAccent is VIOLET and marks AI features.
 */
const lightPalette = {
    white: "#ffffff",
    brandPrimary: "#22d3ee",        // volt cyan — CTA/FAB/active FILL (ink text on it)
    brandPrimaryDark: "#0e7490",    // cyan-deep — readable cyan TEXT/icon on light
    brandSecondary: "#4e6bf0",      // periwinkle — links, protein, info data
    brandBlue: "#1A56F0",           // ZYRON blue — brand lines only, not UI
    brandAccent: "#8e7bf0",         // violet — AI features
    brandDark: "#f4f5f7",           // CANVAS (cool slate)
    brandLight: "#12151a",          // INK
    // Text/icons ON a cyan fill. Dark in BOTH schemes — brandLight flips
    // with the scheme and would go near-white on a cyan button in dark.
    onAccent: "#0e1a1c",
    surface: "#ffffff",
    surfaceElevated: "#ebedf1",     // sunken — insets, tracks, tiles
    surfaceSunken: "#f7f8fa",       // sunken2 — subtle tiles / thumbs
    contentPrimary: "#12151a",
    contentSecondary: "#565c66",
    contentTertiary: "#6b727d",
    contentMuted: "#9aa1ac",
    border: "#e3e6ea",
    borderStrong: "#d2d7de",
    // Web-only: page background behind the centered app column
    // (app/_layout.tsx). TS-only token — no className counterpart needed.
    webGutter: "#e7e9ed",
    success: "#2e9f66",
    error: "#e1553c",               // warm coral (never a pure red)
    warning: "#d6971f",
    info: "#4e6bf0",
    infoSoft: "rgba(78, 107, 240, 0.1)",
    macroProtein: "#4e6bf0",
    macroCarbs: "#e39a2e",
    macroFat: "#ec6a88",
    // Soft / tint fills
    brandPrimarySoft: "#defafb",    // cyan-soft — selected-state tint
    brandAccentSoft: "#eeeafb",     // violet-soft — AI card bg
    brandAccentBorder: "rgba(142, 123, 240, 0.35)",
    successSoft: "rgba(46, 159, 102, 0.12)",
    // Dark "feature" cards (energy card, active workout, membership)
    heroFrom: "#1b2027",
    heroTo: "#0b0e12",
    onHero: "#f2f4f7",
    onHeroDim: "rgba(242, 244, 247, 0.58)",
    heroTrack: "rgba(242, 244, 247, 0.10)",
    headerGradFrom: "#ffffff",
    headerGradTo: "#f4f5f7",
};

export type Palette = { [K in keyof typeof lightPalette]: string };
export type PaletteColor = keyof Palette;

const darkPalette: Palette = {
    white: "#ffffff",
    brandPrimary: "#3ee0f0",        // bright cyan reads as fill AND text on dark
    brandPrimaryDark: "#3ee0f0",
    brandSecondary: "#7a93ff",
    brandBlue: "#4b7bff",           // lifted: #1A56F0 is 3.2:1 on the dark canvas
    brandAccent: "#a594ff",
    brandDark: "#101317",           // CANVAS (cool charcoal)
    brandLight: "#f2f4f7",          // INK
    onAccent: "#0a1517",
    surface: "#1a1e24",
    surfaceElevated: "#242a32",
    surfaceSunken: "#20242b",
    contentPrimary: "#f2f4f7",
    contentSecondary: "#a9b0ba",
    contentTertiary: "#8b929d",
    contentMuted: "#6d7480",
    border: "#262b33",
    borderStrong: "#333944",
    // Darker than the canvas so the app column pops on dark web
    webGutter: "#070909",
    success: "#37c07e",
    error: "#f26b52",
    warning: "#e7ae3f",
    info: "#7a93ff",
    infoSoft: "rgba(122, 147, 255, 0.16)",
    macroProtein: "#7a93ff",
    macroCarbs: "#eeaa4a",
    macroFat: "#f284a0",
    brandPrimarySoft: "#123338",
    brandAccentSoft: "#2a2540",
    brandAccentBorder: "rgba(165, 148, 255, 0.35)",
    successSoft: "rgba(55, 192, 126, 0.15)",
    heroFrom: "#1a1f26",
    heroTo: "#080a0e",
    onHero: "#f2f4f7",
    onHeroDim: "rgba(242, 244, 247, 0.58)",
    heroTrack: "rgba(242, 244, 247, 0.10)",
    headerGradFrom: "#1a1e24",
    headerGradTo: "#101317",
};

export const palettes: { light: Palette; dark: Palette } = {
  light: lightPalette,
  dark: darkPalette,
};

export function useColors(): Palette {
  // useThemeScheme (not RN useColorScheme): on web an explicit toggle can't
  // reach Appearance, so the effective scheme lives in the theme store.
  const scheme = useThemeScheme();
  return palettes[scheme];
}
```

## `src/theme/theme-overrides.css` (151 lines)

```css
/* WEB ONLY — loaded via theme-overrides.web.ts (native resolves the empty
   theme-overrides.ts instead, so react-native-css never parses this file).

   Explicit theme override: applyThemeMode() in theme-mode.ts toggles a
   .light/.dark class on <html>. These blocks out-rank both the layered
   :root defaults and the unlayered prefers-color-scheme block in global.css
   (:root.light / :root.dark = 0-2-0 specificity vs :root = 0-1-0), so the
   class wins regardless of the OS scheme. No class = system mode = the
   global.css media block behaves as before.

   KEEP IN SYNC with src/global.css (both :root blocks). */

:root.light {
  --hb-brand-primary: #22d3ee;
  --hb-brand-secondary: #4e6bf0;
  --hb-brand-blue: #1a56f0;
  --hb-brand-accent: #8e7bf0;
  --hb-brand-accent-soft: #eeeafb;
  --hb-brand-accent-border: rgba(142, 123, 240, 0.35);
  --hb-brand-primary-soft: #defafb;
  --hb-brand-dark: #f4f5f7;
  --hb-brand-light: #12151a;
  --hb-on-accent: #0e1a1c;
  --hb-brand-primary-light: #67e8f9;
  --hb-brand-primary-dark: #0e7490;
  --hb-brand-secondary-light: #7a93ff;
  --hb-brand-secondary-dark: #3350d8;

  --hb-surface: #ffffff;
  --hb-surface-elevated: #ebedf1;
  --hb-surface-sunken: #f7f8fa;

  --hb-content-primary: #12151a;
  --hb-content-secondary: #565c66;
  --hb-content-tertiary: #6b727d;
  --hb-content-muted: #9aa1ac;

  --hb-border: #e3e6ea;
  --hb-border-strong: #d2d7de;

  --hb-hero-from: #1b2027;
  --hb-hero-to: #0b0e12;
  --hb-on-hero: #f2f4f7;
  --hb-on-hero-dim: rgba(242, 244, 247, 0.58);
  --hb-hero-track: rgba(242, 244, 247, 0.1);

  --hb-success: #2e9f66;
  --hb-success-soft: rgba(46, 159, 102, 0.12);
  --hb-error: #e1553c;
  --hb-error-soft: rgba(225, 85, 60, 0.1);
  --hb-warning: #d6971f;
  --hb-warning-soft: rgba(214, 151, 31, 0.12);
  --hb-info: #4e6bf0;
  --hb-info-soft: rgba(78, 107, 240, 0.1);

  --hb-badge-breakfast: #e39a2e;
  --hb-badge-breakfast-soft: rgba(227, 154, 46, 0.12);
  --hb-badge-lunch: #2e9f66;
  --hb-badge-lunch-soft: rgba(46, 159, 102, 0.12);
  --hb-badge-dinner: #8e7bf0;
  --hb-badge-dinner-soft: rgba(142, 123, 240, 0.12);
  --hb-badge-snack: #ec6a88;
  --hb-badge-snack-soft: rgba(236, 106, 136, 0.12);

  --primary: 34 211 238;
  --primary-foreground: 14 26 28;
  --card: 255 255 255;
  --secondary: 78 107 240;
  --secondary-foreground: 255 255 255;
  --background: 244 245 247;
  --popover: 255 255 255;
  --popover-foreground: 18 21 26;
  --muted: 235 237 241;
  --muted-foreground: 107 114 125;
  --destructive: 225 85 60;
  --foreground: 18 21 26;
  --input: 235 237 241;
  --ring: 210 215 222;
  --accent: 235 237 241;
  --accent-foreground: 18 21 26;
}

:root.dark {
  --hb-brand-primary: #3ee0f0;
  --hb-brand-secondary: #7a93ff;
  --hb-brand-blue: #4b7bff;
  --hb-brand-accent: #a594ff;
  --hb-brand-accent-soft: #2a2540;
  --hb-brand-accent-border: rgba(165, 148, 255, 0.35);
  --hb-brand-primary-soft: #123338;
  --hb-brand-dark: #101317;
  --hb-brand-light: #f2f4f7;
  --hb-on-accent: #0a1517;
  --hb-brand-primary-light: #7cebf7;
  --hb-brand-primary-dark: #3ee0f0;
  --hb-brand-secondary-light: #93a8ff;
  --hb-brand-secondary-dark: #5a76e6;

  --hb-surface: #1a1e24;
  --hb-surface-elevated: #242a32;
  --hb-surface-sunken: #20242b;

  --hb-content-primary: #f2f4f7;
  --hb-content-secondary: #a9b0ba;
  --hb-content-tertiary: #8b929d;
  --hb-content-muted: #6d7480;

  --hb-border: #262b33;
  --hb-border-strong: #333944;

  --hb-hero-from: #1a1f26;
  --hb-hero-to: #080a0e;
  --hb-on-hero: #f2f4f7;
  --hb-on-hero-dim: rgba(242, 244, 247, 0.58);
  --hb-hero-track: rgba(242, 244, 247, 0.1);

  --hb-success: #37c07e;
  --hb-success-soft: rgba(55, 192, 126, 0.15);
  --hb-error: #f26b52;
  --hb-error-soft: rgba(242, 107, 82, 0.15);
  --hb-warning: #e7ae3f;
  --hb-warning-soft: rgba(231, 174, 63, 0.15);
  --hb-info: #7a93ff;
  --hb-info-soft: rgba(122, 147, 255, 0.16);

  --hb-badge-breakfast: #eeaa4a;
  --hb-badge-breakfast-soft: rgba(238, 170, 74, 0.15);
  --hb-badge-lunch: #37c07e;
  --hb-badge-lunch-soft: rgba(55, 192, 126, 0.15);
  --hb-badge-dinner: #a594ff;
  --hb-badge-dinner-soft: rgba(165, 148, 255, 0.15);
  --hb-badge-snack: #f284a0;
  --hb-badge-snack-soft: rgba(242, 132, 160, 0.15);

  --primary: 62 224 240;
  --primary-foreground: 10 21 23;
  --card: 26 30 36;
  --secondary: 122 147 255;
  --secondary-foreground: 243 241 234;
  --background: 16 19 23;
  --popover: 26 30 36;
  --popover-foreground: 242 244 247;
  --muted: 36 42 50;
  --muted-foreground: 139 146 157;
  --destructive: 242 107 82;
  --foreground: 242 244 247;
  --input: 36 42 50;
  --ring: 51 57 68;
  --accent: 36 42 50;
  --accent-foreground: 242 244 247;
}
```

## `components/ui/gluestack-ui-provider/config.ts` (59 lines)

```ts
import { vars } from 'nativewind';

// Habbito palette bridged to gluestack semantic tokens (RGB triplets).
// NATIVE: these vars() maps are NOT the switching mechanism — the dark
// scheme lives in src/global.css (@media prefers-color-scheme, driven by
// RN Appearance). These maps matter on WEB, where index.web.tsx emits them
// as :root{}/.dark{} blocks for the class-based toggle.
// Keep in sync with src/global.css.
// NOTE: --primary is a cyan FILL, so --primary-foreground is ink, not white.
const habbitoLight = {
  '--primary': '34 211 238', // brand-primary (cyan) #22d3ee
  '--primary-foreground': '14 26 28', // ink #0e1a1c — never white on cyan
  '--card': '255 255 255', // surface #ffffff
  '--secondary': '78 107 240', // brand-secondary #4e6bf0
  '--secondary-foreground': '255 255 255',
  '--background': '244 245 247', // canvas #f4f5f7
  '--popover': '255 255 255',
  '--popover-foreground': '18 21 26',
  '--muted': '235 237 241', // surface-elevated #ebedf1
  '--muted-foreground': '107 114 125', // content-tertiary #6b727d
  '--destructive': '225 85 60', // error #e1553c
  '--foreground': '18 21 26',
  '--border': '227 230 234', // border #e3e6ea
  '--input': '235 237 241',
  '--ring': '210 215 222', // border-strong #d2d7de
  '--accent': '235 237 241',
  '--accent-foreground': '18 21 26',
};

const habbitoDark = {
  '--primary': '62 224 240', // brand-primary (cyan) #3ee0f0
  '--primary-foreground': '10 21 23', // ink #0a1517
  '--card': '26 30 36', // surface #1a1e24
  '--secondary': '122 147 255', // brand-secondary #7a93ff
  '--secondary-foreground': '242 244 247',
  '--background': '16 19 23', // canvas #101317
  '--popover': '26 30 36',
  '--popover-foreground': '242 244 247',
  '--muted': '36 42 50', // surface-elevated #242a32
  '--muted-foreground': '139 146 157', // content-tertiary #8b929d
  '--destructive': '242 107 82', // error #f26b52
  '--foreground': '242 244 247',
  '--border': '38 43 51', // border #262b33
  '--input': '36 42 50',
  '--ring': '51 57 68', // border-strong #333944
  '--accent': '36 42 50',
  '--accent-foreground': '242 244 247',
};

export const colors = {
  light: habbitoLight,
  dark: habbitoDark,
};

// Config for nativewind vars() - used by provider
export const config = {
  light: vars(colors.light),
  dark: vars(colors.dark),
};
```

## `tailwind.config.js` (136 lines)

```js
/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: process.env.DARK_MODE ? process.env.DARK_MODE : 'media',
  content: [
    './app/**/*.{html,js,jsx,ts,tsx,mdx}',
    './components/**/*.{html,js,jsx,ts,tsx,mdx}',
    './utils/**/*.{html,js,jsx,ts,tsx,mdx}',
  ],
  presets: [require('nativewind/preset')],
  important: 'html',
  safelist: [
    {
      pattern:
        /(bg|border|text|stroke|fill)-(foreground|card|popover|muted|destructive|border|input|ring|white|chart|sidebar|primary|secondary|typography|background|accent)(\/\d+)?$/,
    },
    {
      pattern:
        /(bg|border|text|stroke|fill)-(card|popover|muted|destructive|primary|secondary|accent|sidebar)-(foreground)(\/\d+)?$/,
    },
  ],
  theme: {
    extend: {
      colors: {
        foreground: 'rgb(var(--foreground)/<alpha-value>)',
        card: {
          DEFAULT: 'rgb(var(--card) / <alpha-value>)',
          foreground: 'rgb(var(--card-foreground) / <alpha-value>)',
        },
        popover: {
          DEFAULT: 'rgb(var(--popover) / <alpha-value>)',
          foreground: 'rgb(var(--popover-foreground) / <alpha-value>)',
        },
        muted: {
          DEFAULT: 'rgb(var(--muted) / <alpha-value>)',
          foreground: 'rgb(var(--muted-foreground) / <alpha-value>)',
        },
        destructive: {
          DEFAULT: 'rgb(var(--destructive) / <alpha-value>)',
        },
        border: 'rgb(var(--border)/<alpha-value>)',
        input: 'rgb(var(--input)/<alpha-value>)',
        ring: 'rgb(var(--ring) / <alpha-value>)',
        white: 'rgb(255 255 255)',
        // Chart colors
        chart: {
          1: 'rgb(var(--chart-1) / <alpha-value>)',
          2: 'rgb(var(--chart-2) / <alpha-value>)',
          3: 'rgb(var(--chart-3) / <alpha-value>)',
          4: 'rgb(var(--chart-4) / <alpha-value>)',
          5: 'rgb(var(--chart-5) / <alpha-value>)',
        },

        // Sidebar colors
        sidebar: {
          'DEFAULT': 'rgb(var(--sidebar) / <alpha-value>)',
          'foreground': 'rgb(var(--sidebar-foreground) / <alpha-value>)',
          'primary': 'rgb(var(--sidebar-primary) / <alpha-value>)',
          'primary-foreground':
            'rgb(var(--sidebar-primary-foreground) / <alpha-value>)',
          'accent': 'rgb(var(--sidebar-accent) / <alpha-value>)',
          'accent-foreground':
            'rgb(var(--sidebar-accent-foreground) / <alpha-value>)',
          'border': 'rgb(var(--sidebar-border))',
          'ring': 'rgb(var(--sidebar-ring) / <alpha-value>)',
        },

        primary: {
          DEFAULT: 'rgb(var(--primary)/<alpha-value>)',
          foreground: 'rgb(var(--primary-foreground)/<alpha-value>)',
        },

        secondary: {
          DEFAULT: 'rgb(var(--secondary)/<alpha-value>)',
          foreground: 'rgb(var(--secondary-foreground)/<alpha-value>)',
        },

        typography: {
          white: '#FFFFFF',
          gray: '#D4D4D4',
          black: '#181718',
        },

        background: {
          DEFAULT: 'rgb(var(--background)/<alpha-value>)',
        },
        accent: {
          DEFAULT: 'rgb(var(--accent)/<alpha-value>)',
          foreground: 'rgb(var(--accent-foreground)/<alpha-value>)',
        },
      },
      fontFamily: {
        heading: undefined,
        body: 'var(--font-sans)',
        mono: 'var(--font-mono)',
        sans: 'var(--font-sans)',
        serif: 'var(--font-serif)',
        // Schibsted Grotesk — titles, card headings and every numeral.
        display: 'var(--font-display)',
        inter: ['var(--font-inter)'],
        georgia: ['Georgia'],
        melno: ['Melno'],
        andika: [
          'Andika_400Regular',
          'Andika_400Regular_Italic',
          'Andika_700Bold',
          'Andika_700Bold_Italic',
        ],
        outfit: [
          'Outfit_400Regular',
          'Outfit_500Medium',
          'Outfit_600SemiBold',
          'Outfit_700Bold',
          'Outfit_800ExtraBold',
          'Outfit_900Black',
        ],
      },
      fontWeight: {
        extrablack: '950',
      },
      fontSize: {
        '2xs': '10px',
      },
      boxShadow: {
        'hard-1': '-2px 2px 8px 0px rgba(38, 38, 38, 0.20)',
        'hard-2': '0px 3px 10px 0px rgba(38, 38, 38, 0.20)',
        'hard-3': '2px 2px 8px 0px rgba(38, 38, 38, 0.20)',
        'hard-4': '0px -3px 10px 0px rgba(38, 38, 38, 0.20)',
        'hard-5': '0px 2px 10px 0px rgba(38, 38, 38, 0.10)',
        'soft-1': '0px 0px 10px rgba(38, 38, 38, 0.1)',
        'soft-2': '0px 0px 20px rgba(38, 38, 38, 0.2)',
        'soft-3': '0px 0px 30px rgba(38, 38, 38, 0.1)',
        'soft-4': '0px 0px 40px rgba(38, 38, 38, 0.1)',
      },
    },
  },
};
```

## `globals.css` (1 lines)

```css
@import "tailwindcss";
```

## `postcss.config.mjs` (5 lines)

```js
export default {
  plugins: {
    "@tailwindcss/postcss": {},
  },
};
```

## `metro.config.js` (14 lines)

```js
const { getDefaultConfig } = require("expo/metro-config");
const { withNativewind } = require("nativewind/metro");

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

module.exports = withNativewind(config, {
  // inline variables break PlatformColor in CSS variables
  inlineVariables: false,
  // Global className support required by gluestack-ui components
  // (components/ui/*), which style RN primitives via className.
  // The src/tw wrapper keeps working alongside it.
  globalClassNamePolyfill: true,
});
```

