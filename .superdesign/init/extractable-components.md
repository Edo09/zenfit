# ZYRON — Extractable Components

Menu of UI pieces that can become reusable Superdesign `DraftComponent`s. Full source lives in `layouts.md` (layout chrome) and `components.md` (primitives). All are React Native + NativeWind (Tailwind v4 tokens from `theme.md`); designs should be phone-width (~390px), light + dark.

Extractable props = only per-page state/navigation/visibility values. Everything else (icons, copy, classes, colors, images) is hardcoded.

---

## Layout Components (appear on most pages)

## FloatingTabBar
- Source: `src/components/floating-tab-bar.tsx`
- Category: layout
- Description: Floating rounded bottom dock (inset 16px, radius 26, height 66, surface + hairline + soft shadow) with 5 tabs; active tab = ink icon/label + 5px cyan dot above the icon. On every tab screen and pushed screens.
- Extractable props: activeTab (string: "home" | "train" | "fuel" | "progress" | "you", default: "home")
- Hardcoded: tab order, labels (Inicio / Entrena / Nutrición / Progreso / Tú — EN: Home / Train / Fuel / Progress / You), lucide icons (home, dumbbell, utensils, chart-column, user), dot color `brand-primary`, shadow, all CSS

## ScreenHeader (HeaderPanel)
- Source: `src/components/ui/header-panel.tsx` (+ title pattern used in `app/(tabs)/index.tsx`, `routines/index.tsx`, `meals/index.tsx`, `progress/index.tsx`)
- Category: layout
- Description: Tab-root page header on the flat canvas — safe-area top + 14px, 20px gutter; Schibsted 27px title with optional tertiary subtitle line and optional round overflow/settings button on the right.
- Extractable props: title (string, default: "Progreso"), subtitle (string, default: ""), showMenuButton (boolean, default: false)
- Hardcoded: DisplayText 27px style, subtitle text-sm content-tertiary, 44px round surface button with more-vertical icon, padding, all CSS

## AppScreen (Screen wrapper)
- Source: `src/components/ui/screen.tsx`
- Category: layout
- Description: Standard page wrapper: canvas background, scroll content with 20px gutter and 20px vertical gap, bottom padding to clear the dock, optional pinned footer bar (sticky CTA above the dock).
- Extractable props: showFooter (boolean, default: false)
- Hardcoded: `bg-brand-dark`, `px-5 py-6 gap-5`, cyan pull-to-refresh tint, footer bar style (canvas bg, top hairline, `DOCK_CLEARANCE` bottom padding), all CSS

## StickyActionFooter
- Source: footer pattern in `app/(tabs)/routines/[id].tsx`, `app/(tabs)/profile.tsx`, `app/(tabs)/meals/create.tsx` (passed to `Screen.footer`)
- Category: layout
- Description: Bar pinned above the floating dock holding a full-width cyan primary Button (e.g. "Start workout", "Save changes", "Add to diary"), optional secondary button / error line.
- Extractable props: showSecondary (boolean, default: false), disabled (boolean, default: false)
- Hardcoded: button labels/icons, `px-5 pt-3 border-t border-border bg-brand-dark`, bottom padding 96 + safe area, all CSS

## NativeStackHeader
- Source: `screenOptions` in `app/(tabs)/routines/_layout.tsx`, `meals/_layout.tsx`, `progress/_layout.tsx`, `app/(tabs)/_layout.tsx` (Settings)
- Category: layout
- Description: Native header for pushed/modal screens (Add food, Edit food, New routine, Historial, Settings): canvas background, no shadow, Schibsted Grotesk 700 18px centered title, chevron-left back.
- Extractable props: title (string, default: "Historial"), showBack (boolean, default: true)
- Hardcoded: colors (`brand-dark` bg, `content-primary` tint), font, chevron icon, all CSS

## RestTimerBar
- Source: `src/components/rest-timer-bar.tsx`
- Category: layout
- Description: Floating rest-countdown card that sits just above the dock on any tab: 4px cyan progress strip, big Schibsted mm:ss, exercise name, pause/resume and skip circle buttons; turns green when done.
- Extractable props: visible (boolean, default: true), isDone (boolean, default: false), isPaused (boolean, default: false)
- Hardcoded: timer value text, label, icons (pause/play/x), surface card rounded-3xl, all CSS

## OfflineBanner
- Source: `src/components/offline-banner.tsx`
- Category: layout
- Description: Thin global status strip under the status bar — amber "offline · N pending changes" or info-tinted "syncing", hidden otherwise.
- Extractable props: state (string: "hidden" | "offline" | "syncing", default: "hidden"), pendingCount (number, default: 0)
- Hardcoded: copy, wifi-off / refresh icons, warning-soft / info-soft backgrounds, all CSS

## BrandMark
- Source: `src/components/brand-mark.tsx`
- Category: layout
- Description: ZYRON logo lockup as inline SVG — blue chevron "A" mark (#1A56F0) over the outlined ZYRON wordmark (ink color), optional "TRAIN • EVOLVE • CONQUER" tagline. Currently only on Login/Register (no logo in tab screens).
- Extractable props: showTagline (boolean, default: false)
- Hardcoded: SVG path geometry, ZYRON blue, wordmark color = content-primary, proportions (wordmark cap height = 19% of mark width), all CSS

## FAB
- Source: `src/components/ui/fab.tsx`
- Category: layout
- Description: Cyan pill floating action button (icon + short label, 56px tall, cyan glow) anchored bottom-right above the dock on Routines ("New"), Nutrition ("Add food"), Progress ("Log workout").
- Extractable props: visible (boolean, default: true)
- Hardcoded: plus icon, label text, `bg-brand-primary` + `on-accent` ink, glow shadow, position (right 20, bottom 96 + inset), all CSS

---

## Basic Components (used across pages)

## Button
- Source: `src/components/ui/button.tsx`
- Category: basic
- Description: Rounded CTA — primary cyan fill with ink label + cyan glow, secondary surface with strong border, ghost cyan-deep text, destructive soft-red; sizes sm (pill), md/lg (rounded-2xl, Schibsted label).
- Extractable props: variant (string: "primary" | "secondary" | "ghost" | "destructive", default: "primary"), disabled (boolean, default: false), isLoading (boolean, default: false)
- Hardcoded: label text, icon, size classes, glow shadow, all CSS

## Card
- Source: `src/components/ui/card.tsx` (`Card`)
- Category: basic
- Description: Default content panel — surface bg, 1px hairline border, 24px radius, 20px padding, no shadow.
- Extractable props: none
- Hardcoded: `bg-surface border border-border rounded-3xl p-5`, all CSS

## FeatureCard
- Source: `src/components/ui/card.tsx` (`FeatureCard` + `HeroGradient`)
- Category: basic
- Description: The one "loud" dark surface per screen — vertical hero gradient (#1b2027 → #0b0e12), on-hero white text, hero-track dividers. Used for Home energy budget, coach routine hero, Progress hero, profile goal, membership, scan-your-meal.
- Extractable props: none
- Hardcoded: gradient colors, 24px radius, padding, all CSS

## Chip
- Source: `src/components/ui/chip.tsx`
- Category: basic
- Description: Rounded pill filter/tag; unselected surface + hairline + secondary text, selected cyan-soft + cyan border + cyan-deep text; violet "ai" tone.
- Extractable props: isSelected (boolean, default: false), tone (string: "default" | "ai", default: "default")
- Hardcoded: label text, optional icon, all CSS

## SegmentedControl
- Source: `src/components/ui/segmented-control.tsx` (also `src/components/progress/period-toggle.tsx`)
- Category: basic
- Description: Full-width pill toggle on a sunken track; active segment = ink fill with canvas-colored Schibsted label, optional count badges. Used for Coach/Mine (Routines), Plan/Supplements/Diary (Nutrition), Week/Month (Progress), training/rest day.
- Extractable props: activeSegment (string, default: first segment key), showCounts (boolean, default: false)
- Hardcoded: segment labels, all CSS

## StatCard
- Source: `src/components/stat-card.tsx`
- Category: basic
- Description: KPI tile — caption, sunken 36px icon chip, Schibsted 24px numeral (+unit); compact 3-up variant.
- Extractable props: isCompact (boolean, default: false)
- Hardcoded: label, value, icon, cyan-deep icon color, all CSS

## SectionHeader
- Source: `src/components/ui/section-header.tsx`
- Category: basic
- Description: Section title row — Schibsted 19px title + quiet cyan-deep "See all" link (Home sections).
- Extractable props: showAction (boolean, default: true)
- Hardcoded: title text, action text, all CSS

## Input
- Source: `src/components/ui/input.tsx`
- Category: basic
- Description: Labeled field — surface bg, hairline, 16px radius, optional left icon, password eye toggle, error (coral border + message) or helper text; lg size on auth.
- Extractable props: hasError (boolean, default: false), isFocused (boolean, default: false)
- Hardcoded: label, placeholder, icon, all CSS

## ProgressBar
- Source: `src/components/ui/progress-bar.tsx`
- Category: basic
- Description: Capsule progress bar (cyan fill on sunken track; hero-track on dark cards; macro colors for P/C/F).
- Extractable props: value (number 0..1, default: 0.6)
- Hardcoded: height, colors, all CSS

## Ring
- Source: `src/components/progress/ring.tsx`
- Category: basic
- Description: SVG progress ring with centered Schibsted numeral + caps caption (Nutrition calorie ring 104px, Progress compliance ring 88px).
- Extractable props: value (number 0..1, default: 0.75)
- Hardcoded: size, stroke width, colors, center content, all CSS

## RoutineCard
- Source: `src/components/routine-card.tsx`
- Category: basic
- Description: Routine list row — 68px rounded photo thumb, Schibsted name, one-line description, Coach (cyan) / AI (violet) / day (cyan-soft) pills, chevron, trash overlay.
- Extractable props: isCoachAssigned (boolean, default: false), isAI (boolean, default: false), showDelete (boolean, default: true)
- Hardcoded: image, name, description, day label, icons, all CSS

## WorkoutCarouselCard
- Source: `src/components/workout-carousel.tsx` (`CarouselItem` + page dots)
- Category: basic
- Description: 216px full-width photo card with bottom ink fade, cyan "Ready to start" pill, 25px white title, description, 44px round play button; capsule page dots below (active 18×4 cyan).
- Extractable props: activePage (number, default: 0)
- Hardcoded: routine photo, title, description, play icon, all CSS

## ExerciseRowCard
- Source: exercise card inside `app/(tabs)/routines/[id].tsx` (lines 435-592)
- Category: basic
- Description: Exercise row in routine detail — check-circle toggle, 80px demo tile (GIF thumb or "01" numeral + play), name + "4 × 8 · 60 kg", trash; sunken rest-timer row (timer icon, mm:ss, "rest between sets"); collapsible numbered "How to" steps.
- Extractable props: isCompleted (boolean, default: false), isResting (boolean, default: false), stepsOpen (boolean, default: false)
- Hardcoded: exercise name, target line, demo media, step text, icons, all CSS

## HeroIconButton
- Source: `app/(tabs)/routines/[id].tsx` (lines 674-700)
- Category: basic
- Description: 44px translucent dark round button with light hairline, used over photos/hero gradients (back, info, close).
- Extractable props: none
- Hardcoded: icon (arrow-left / info / x), rgba colors, all CSS

## DiarySlotCard
- Source: `src/components/diary-slot.tsx`
- Category: basic
- Description: Meal-slot card — icon tile + slot name + kcal total, food rows on sunken tiles (optional 48px photo, portion, colored P/C/F macro tags, kcal, trash, Coach pill), dashed camera "Add food" row.
- Extractable props: isEmpty (boolean, default: false)
- Hardcoded: slot name/icon, food rows, macro colors, all CSS

## EmptyState
- Source: `src/components/empty-state.tsx`
- Category: basic
- Description: Centered empty block — 64px rounded icon tile, Schibsted 19px title, tertiary subtitle, optional primary CTA.
- Extractable props: showAction (boolean, default: true)
- Hardcoded: icon, title, subtitle, CTA label, all CSS

## Toast
- Source: `src/components/ui/toast.tsx`
- Category: basic
- Description: Top-anchored surface toast with 4px colored left accent, status icon and message.
- Extractable props: type (string: "success" | "error" | "info", default: "success")
- Hardcoded: message, icons, all CSS

## ConfirmDialog
- Source: `src/components/ui/dialog.tsx` (gluestack AlertDialog)
- Category: basic
- Description: Centered modal card (surface, 24px radius) with title, message and Cancel (secondary) + Confirm (primary or soft-red destructive) buttons.
- Extractable props: isDestructive (boolean, default: false)
- Hardcoded: title, message, button labels, all CSS

## MembershipCard
- Source: `src/components/membership-card.tsx`
- Category: basic
- Description: Dark FeatureCard — sparkles + caps "Membership", status pill, plan name, expiry line (amber when ≤7 days / expired).
- Extractable props: status (string: "active" | "expired" | "paused" | "cancelled" | "none", default: "active")
- Hardcoded: plan name, dates, copy, all CSS

## AIPlanCard
- Source: `src/components/ai-plan-card.tsx`
- Category: basic
- Description: The violet AI card — sparkles tile, title/subtitle, soft violet corner wash, full-width or compact "Generate" button; opens a focus-chip confirm dialog.
- Extractable props: isCompact (boolean, default: false), isOffline (boolean, default: false)
- Hardcoded: copy, violet colors, icons, all CSS
