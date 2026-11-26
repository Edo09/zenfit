# ZYRON — Shared UI Components

Full source of the shared UI primitives the screens are built from. Stack: Expo 57 / React Native 0.86, expo-router, NativeWind 5 (preview) + react-native-css with Tailwind v4 utilities, gluestack-ui v5 as the low-level base, lucide-react-native icons, react-native-svg, reanimated 4.

## How styling works here (read first)

- **`className` comes from the `src/tw` wrappers**, not raw RN primitives: screens import `View`, `Text`, `Pressable`, `ScrollView`, `TextInput` from `@/src/tw`. `Text`/`TextInput` inject `font-app` (Hanken Grotesk 400) as the default face.
- **Colors are semantic tokens** (`bg-surface`, `text-content-primary`, `bg-brand-primary`, `text-on-accent`, `border-border`, `bg-hero-*`, ...) defined in `src/global.css` and mirrored in TS by `useColors()` (`src/theme/colors.ts`) for props className cannot reach (icon colors, shadows, SVG fills). Light + dark switch at runtime. See `theme.md`.
- **Two type faces**: `DisplayText` (Schibsted Grotesk — titles and ALL numerals) and everything else in Hanken Grotesk via `font-normal/medium/semibold/bold/extrabold/black`. `CapsLabel` is the small uppercase eyebrow. Orbitron (`font-brand`) is for the brand tagline only.
- **Brand color rules**: `brand-primary` (volt cyan `#22d3ee` / dark `#3ee0f0`) is a FILL — text on it is `on-accent` (near-black), never white. Cyan as text uses `brand-primary-dark` (`#0e7490` light). Violet `brand-accent` marks AI features only. Dark gradient `FeatureCard` is the one "loud" surface per screen.
- **Motion**: `src/lib/motion.tsx` — `PressableScale` (0.97 press scale), `enter()/exit()/pop()/staggered(i)` reanimated presets, 150/250/400ms, cubic ease-out, no bounce.
- Import path alias: `@/*` → repo root (`tsconfig.json`). The barrel `@/src/components/ui` re-exports every primitive below.
- `Screen` and `HeaderPanel` (the page wrappers) are in `layouts.md`, not duplicated here.
- `src/components/ui/badge.tsx` is exported but currently unused by any screen (kept for completeness).

---

## 1. Styling infrastructure

### tw primitives (View, Text, Pressable, ScrollView, TextInput, Link, AnimatedScrollView)

- File: `src/tw/index.tsx` (132 lines)
- Description: className-aware wrappers around RN primitives via react-native-css useCssElement; Text/TextInput add the default font-app face.
- Key props: className, contentContainerClassName (ScrollView)

```tsx
import { useNativeVariable as useFunctionalVariable } from "react-native-css";

import { useCssElement } from "./css";

import { Link as RouterLink } from "expo-router";
import Animated from "react-native-reanimated";
import React from "react";
import {
  View as RNView,
  Text as RNText,
  Pressable as RNPressable,
  ScrollView as RNScrollView,
  TouchableHighlight as RNTouchableHighlight,
  TextInput as RNTextInput,
  StyleSheet,
} from "react-native";

// CSS-enabled Link
export const Link = (
  props: React.ComponentProps<typeof RouterLink> & { className?: string }
) => {
  return useCssElement(RouterLink, props, { className: "style" });
};

Link.Trigger = RouterLink.Trigger;
Link.Menu = RouterLink.Menu;
Link.MenuAction = RouterLink.MenuAction;
Link.Preview = RouterLink.Preview;

// CSS Variable hook
export const useCSSVariable =
  process.env.EXPO_OS !== "web"
    ? useFunctionalVariable
    : (variable: string) => `var(${variable})`;

// View
export type ViewProps = React.ComponentProps<typeof RNView> & {
  className?: string;
};

export const View = (props: ViewProps) => {
  return useCssElement(RNView, props, { className: "style" });
};
View.displayName = "CSS(View)";

// Text
// `font-app` (global.css) is the app-wide default face — RN doesn't inherit
// font-family, so it must be set per element. Base-layer, so any explicit
// font-* utility in the caller's className overrides it.
export const Text = (
  props: React.ComponentProps<typeof RNText> & { className?: string }
) => {
  return useCssElement(
    RNText,
    { ...props, className: props.className ? `font-app ${props.className}` : "font-app" },
    { className: "style" }
  );
};
Text.displayName = "CSS(Text)";

// ScrollView
export const ScrollView = (
  props: React.ComponentProps<typeof RNScrollView> & {
    className?: string;
    contentContainerClassName?: string;
    // React 19 ref-as-prop; forwarded through useCssElement to RNScrollView
    ref?: React.Ref<RNScrollView>;
  }
) => {
  return useCssElement(RNScrollView, props, {
    className: "style",
    contentContainerClassName: "contentContainerStyle",
  });
};
ScrollView.displayName = "CSS(ScrollView)";

// Pressable
export const Pressable = (
  props: React.ComponentProps<typeof RNPressable> & { className?: string }
) => {
  return useCssElement(RNPressable, props, { className: "style" });
};
Pressable.displayName = "CSS(Pressable)";

// TextInput
export const TextInput = (
  props: React.ComponentProps<typeof RNTextInput> & { className?: string }
) => {
  return useCssElement(
    RNTextInput,
    { ...props, className: props.className ? `font-app ${props.className}` : "font-app" },
    { className: "style" }
  );
};
TextInput.displayName = "CSS(TextInput)";

// AnimatedScrollView
export const AnimatedScrollView = (
  props: React.ComponentProps<typeof Animated.ScrollView> & {
    className?: string;
    contentClassName?: string;
    contentContainerClassName?: string;
  }
) => {
  return useCssElement(Animated.ScrollView, props, {
    className: "style",
    contentClassName: "contentContainerStyle",
    contentContainerClassName: "contentContainerStyle",
  });
};

// TouchableHighlight with underlayColor extraction
function XXTouchableHighlight(
  props: React.ComponentProps<typeof RNTouchableHighlight>
) {
  // @ts-expect-error: underlayColor is injected by CSS runtime, not part of ViewStyle
  const { underlayColor, ...style } = StyleSheet.flatten(props.style) || {};
  return (
    <RNTouchableHighlight
      underlayColor={underlayColor}
      {...props}
      style={style}
    />
  );
}

export const TouchableHighlight = (
  props: React.ComponentProps<typeof RNTouchableHighlight>
) => {
  return useCssElement(XXTouchableHighlight, props, { className: "style" });
};
TouchableHighlight.displayName = "CSS(TouchableHighlight)";
```

### AnimatedView / AnimatedPressable

- File: `src/tw/animated.tsx` (27 lines)
- Description: className-aware reanimated View and Pressable (entering/exiting/layout animations + className).
- Key props: className, entering, exiting, style

```tsx
import React from "react";
import { Pressable as RNPressable } from "react-native";
import RNAnimated from "react-native-reanimated";

import { useCssElement } from "./css";

// className-aware reanimated primitives. Same useCssElement pattern as
// AnimatedScrollView in ./index — the css hook wraps the animated component,
// so entering/exiting/layout and animated styles work alongside className.

const RAnimatedPressable = RNAnimated.createAnimatedComponent(RNPressable);

type WithClassName<T> = T & { className?: string };

export function AnimatedView(
  props: WithClassName<React.ComponentProps<typeof RNAnimated.View>>,
) {
  return useCssElement(RNAnimated.View, props, { className: "style" });
}
AnimatedView.displayName = "CSS(Animated.View)";

export function AnimatedPressable(
  props: WithClassName<React.ComponentProps<typeof RAnimatedPressable>>,
) {
  return useCssElement(RAnimatedPressable, props, { className: "style" });
}
AnimatedPressable.displayName = "CSS(Animated.Pressable)";
```

### useCssElement (typed shim)

- File: `src/tw/css.ts` (13 lines)
- Description: Collapses react-native-css generics to avoid TS2590; runtime identical.

```ts
import type React from "react";
import { useCssElement as useCssElementImpl } from "react-native-css";

// react-native-css types useCssElement with `const C` / StyledConfiguration<C>
// generics that blow TS's union-size limit (TS2590) against RN 0.86's
// generated component types. The wrappers in this folder declare their own
// public prop types, so collapse the generic to a simple signature here.
// Runtime is untouched — this is the same function.
export const useCssElement = useCssElementImpl as (
  component: React.ElementType,
  props: object,
  mapping: Record<string, string>,
) => React.ReactElement;
```

### cn

- File: `src/utils/cn.ts` (6 lines)
- Description: clsx + tailwind-merge class combiner used by every component.

```ts
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
```

### Motion presets + PressableScale

- File: `src/lib/motion.tsx` (111 lines)
- Description: App-wide motion language (durations, easing, entering presets, stagger) and the standard press-scale Pressable.
- Key props: PressableScale: haptic, scaleTo (default 0.97), entering, exiting, className, onPress

```tsx
import * as Haptics from "expo-haptics";
import React from "react";
import { Platform, Pressable as RNPressable } from "react-native";
import RNAnimated, {
  Easing,
  FadeIn,
  FadeInDown,
  FadeOut,
  LinearTransition,
  SlideInLeft,
  SlideInRight,
  ZoomIn,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { AnimatedPressable } from "@/src/tw/animated";

// App-wide motion language: quiet timing, no bounce. One easing family,
// three durations; entrances fade + rise 12px, exits fade fast, presses
// scale 0.97. Screens should import from here, not from reanimated.

export const DUR = { fast: 150, base: 250, slow: 400 } as const;
export const EASE_OUT = Easing.out(Easing.cubic);
export const EASE_IN = Easing.in(Easing.cubic);

// react-native-web's Reanimated implementation of TRANSFORM-based entering
// animations (FadeInDown's translateY, SlideIn*'s translateX, ZoomIn's scale)
// doesn't clean up its offset — the element stays shifted "out of place" after
// the animation. Opacity-only FadeIn/FadeOut are unaffected. So on web every
// transform entrance degrades to a plain fade; native keeps the full motion.
// (Same reason itemLayoutAnimation is already web-gated at the FlatList sites.)
const IS_WEB = Platform.OS === "web";

// Factories, not constants: builder methods like .delay() mutate the
// instance, so a shared const would leak delays between call sites.
export const enter = () =>
  IS_WEB
    ? FadeIn.duration(DUR.base).easing(EASE_OUT)
    : FadeInDown.duration(DUR.base)
        .easing(EASE_OUT)
        .withInitialValues({ opacity: 0, transform: [{ translateY: 12 }] });

export const enterFade = () => FadeIn.duration(DUR.base).easing(EASE_OUT);
export const exit = () => FadeOut.duration(DUR.fast).easing(EASE_IN);
export const pop = () =>
  IS_WEB
    ? FadeIn.duration(DUR.fast).easing(EASE_OUT)
    : ZoomIn.duration(DUR.fast).easing(EASE_OUT);
export const slideEnter = (direction: 1 | -1) =>
  IS_WEB
    ? FadeIn.duration(DUR.base).easing(EASE_OUT)
    : (direction === 1 ? SlideInRight : SlideInLeft)
        .duration(DUR.base)
        .easing(EASE_OUT);
export const layout = () => LinearTransition.duration(DUR.base).easing(EASE_OUT);

// Stagger only the first few items; cells mounted later (FlatList windowing
// on scroll, refetch inserts) animate immediately instead of queueing.
export const STAGGER_MS = 40;
export const STAGGER_CAP = 6;
export const staggered = (index: number) =>
  enter().delay(index < STAGGER_CAP ? index * STAGGER_MS : 0);

// Typed off the plain RN Pressable: createAnimatedComponent's generated prop
// types wrap everything in SharedValue unions, which breaks callers.
type AnimatedViewProps = React.ComponentProps<typeof RNAnimated.View>;
type PressableScaleProps = React.ComponentProps<typeof RNPressable> & {
  className?: string;
  haptic?: boolean;
  scaleTo?: number;
  entering?: AnimatedViewProps["entering"];
  exiting?: AnimatedViewProps["exiting"];
};

/** Pressable with scale-down feedback; the app's standard press affordance. */
export function PressableScale({
  haptic = false,
  scaleTo = 0.97,
  style,
  onPress,
  onPressIn,
  onPressOut,
  ...rest
}: PressableScaleProps) {
  const scale = useSharedValue(1);
  const pressStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));
  return (
    <AnimatedPressable
      {...rest}
      style={[style, pressStyle]}
      onPressIn={(e) => {
        // .set(), not .value=: React Compiler flags the assignment as an
        // illegal mutation (Reanimated added get/set for compiler compat)
        scale.set(withTiming(scaleTo, { duration: 100, easing: EASE_OUT }));
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        scale.set(withTiming(1, { duration: DUR.fast, easing: EASE_OUT }));
        onPressOut?.(e);
      }}
      onPress={(e) => {
        if (haptic) Haptics.selectionAsync().catch(() => {});
        onPress?.(e);
      }}
    />
  );
}
```

---

## 2. App UI primitives (`src/components/ui/`)

### UI barrel

- File: `src/components/ui/index.ts` (19 lines)
- Description: Re-exports all primitives; screens import from '@/src/components/ui'.

```ts
export { Badge, type BadgeVariant } from "./badge";
export { Button } from "./button";
export { Card, FeatureCard, HeroGradient } from "./card";
export { Chip } from "./chip";
export { HeaderPanel } from "./header-panel";
export { Icon, type IconName } from "./icon";
export { CapsLabel, DisplayText } from "./typography";
export { ConfirmDialog } from "./dialog";
export { ErrorState } from "./error-state";
export { FAB } from "./fab";
export { Input } from "./input";
export { ProgressBar } from "./progress-bar";
export { Screen } from "./screen";
export { SectionHeader } from "./section-header";
export { SegmentedControl, type Segment } from "./segmented-control";
export { SearchableSelectField, type SearchableSelectOption } from "./searchable-select";
export { SelectField, type SelectFieldOption } from "./select-field";
export { LoadingBlock, Spinner } from "./spinner";
export { ToastProvider, useToast } from "./toast";
```

### DisplayText / CapsLabel

- File: `src/components/ui/typography.tsx` (101 lines)
- Description: DisplayText = Schibsted Grotesk titles/numerals with size-based negative tracking; CapsLabel = small uppercase Hanken 700 eyebrow.
- Key props: DisplayText: size (px, required), weight (semibold|bold|extrabold), tabular, className, numberOfLines, adjustsFontSizeToFit. CapsLabel: size (default 10), em (tracking, default 0.14), className

```tsx
import React from "react";
import type { StyleProp, TextStyle } from "react-native";

import { Text } from "@/src/tw";
import { cn } from "@/src/utils/cn";

/* Habbito type primitives. Two faces only: Schibsted Grotesk for titles and
   every numeral (DisplayText), Hanken Grotesk for everything else. Mixed
   case throughout — caps are a sparing accent, never a headline. */

type DisplayWeight = "semibold" | "bold" | "extrabold";

const WEIGHT_CLASS: Record<DisplayWeight, string> = {
  semibold: "font-display-semibold",
  bold: "font-display",
  extrabold: "font-display-extrabold",
};

type DisplayTextProps = {
  /** Font size in px. Tracking tightens automatically as size grows. */
  size: number;
  weight?: DisplayWeight;
  /** Lock digit widths so counters don't jitter while animating. */
  tabular?: boolean;
  className?: string;
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
  adjustsFontSizeToFit?: boolean;
  children: React.ReactNode;
};

/**
 * Schibsted Grotesk — screen titles, card titles, stat and hero numerals.
 * Letter-spacing follows the spec ramp: −0.01em at body sizes down to
 * −0.03em on the big hero numerals.
 */
export function DisplayText({
  size,
  weight = "bold",
  tabular = false,
  className,
  style,
  numberOfLines,
  adjustsFontSizeToFit,
  children,
}: DisplayTextProps) {
  const trackingEm = size >= 32 ? -0.03 : size >= 22 ? -0.02 : -0.01;
  return (
    <Text
      numberOfLines={numberOfLines}
      adjustsFontSizeToFit={adjustsFontSizeToFit}
      className={cn(WEIGHT_CLASS[weight], "text-content-primary", className)}
      style={[
        {
          fontSize: size,
          lineHeight: Math.round(size * (size >= 32 ? 1.04 : 1.18)),
          letterSpacing: size * trackingEm,
        },
        tabular && { fontVariant: ["tabular-nums"] },
        style,
      ]}
    >
      {children}
    </Text>
  );
}

type CapsLabelProps = {
  /** Font size in px; letter-spacing derives from it. */
  size?: number;
  /** Letter-spacing in em (spec: 0.12–0.16em). */
  em?: number;
  className?: string;
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
  children: React.ReactNode;
};

/**
 * Small uppercase eyebrow — Hanken 700, wide tracking. Used sparingly for
 * section eyebrows and tile captions; never for headlines.
 * Letter-spacing computed in px (RN has no em units).
 */
export function CapsLabel({
  size = 10,
  em = 0.14,
  className,
  style,
  numberOfLines,
  children,
}: CapsLabelProps) {
  return (
    <Text
      numberOfLines={numberOfLines}
      className={cn("font-bold uppercase text-content-tertiary", className)}
      style={[{ fontSize: size, letterSpacing: size * em }, style]}
    >
      {children}
    </Text>
  );
}
```

### Button

- File: `src/components/ui/button.tsx` (169 lines)
- Description: Pill/rounded CTA on top of gluestack Button; cyan primary with cyan glow shadow, surface secondary, ghost, soft-red destructive; press scale + haptic; loading spinner.
- Key props: variant (primary|secondary|ghost|destructive), size (sm|md|lg), icon, iconTrailing, loading, disabled, onPress, className, containerClassName, haptic

```tsx
import * as Haptics from "expo-haptics";
import React from "react";
import {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import {
  Button as GSButton,
  ButtonText,
} from "@/components/ui/button";
import { Icon, type IconName } from "@/src/components/ui/icon";
import { Spinner } from "@/src/components/ui/spinner";
import { DUR, EASE_OUT } from "@/src/lib/motion";
import { useColors, type PaletteColor } from "@/src/theme/colors";
import { View } from "@/src/tw";
import { AnimatedView } from "@/src/tw/animated";
import { cn } from "@/src/utils/cn";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "destructive";
export type ButtonSize = "sm" | "md" | "lg";

// gluestack variant that most closely matches, then className restores
// the exact Habbito look on top of it.
const VARIANT_GS: Record<ButtonVariant, "default" | "secondary" | "ghost"> = {
  primary: "default",
  secondary: "secondary",
  ghost: "ghost",
  destructive: "default",
};

const VARIANT_CONTAINER: Record<ButtonVariant, string> = {
  primary: "bg-brand-primary",
  secondary: "bg-surface border border-border-strong",
  ghost: "bg-transparent",
  destructive: "bg-error-soft",
};

// brand-primary is a cyan FILL — its label is ink, never white.
const VARIANT_LABEL: Record<ButtonVariant, string> = {
  primary: "text-on-accent",
  secondary: "text-content-primary",
  ghost: "text-brand-primary-dark",
  destructive: "text-error",
};

const VARIANT_SPINNER: Record<ButtonVariant, PaletteColor> = {
  primary: "onAccent",
  secondary: "contentPrimary",
  ghost: "brandPrimaryDark",
  destructive: "error",
};

const SIZE_CONTAINER: Record<ButtonSize, string> = {
  sm: "px-4 py-2.5 rounded-full",
  md: "px-5 py-3.5 rounded-2xl",
  lg: "w-full py-4 rounded-2xl",
};

const SIZE_LABEL: Record<ButtonSize, string> = {
  sm: "text-sm font-bold",
  md: "text-base font-display",
  lg: "text-base font-display",
};

const SIZE_ICON: Record<ButtonSize, number> = { sm: 16, md: 18, lg: 20 };

type ButtonProps = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  disabled?: boolean;
  icon?: IconName;
  /** Render the icon after the label instead of before it. */
  iconTrailing?: boolean;
  onPress: () => void;
  children: React.ReactNode;
  className?: string;
  /** Layout classes for the press-scale wrapper (e.g. "flex-1" in rows). */
  containerClassName?: string;
  haptic?: boolean;
};

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  disabled = false,
  icon,
  iconTrailing = false,
  onPress,
  children,
  className,
  containerClassName,
  haptic = true,
}: ButtonProps) {
  const inactive = disabled || loading;
  const colors = useColors();
  const accentColor = colors[VARIANT_SPINNER[variant]];
  const scale = useSharedValue(1);
  const pressStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePress = () => {
    if (haptic) {
      Haptics.selectionAsync().catch(() => {});
    }
    onPress();
  };

  const glyph =
    icon != null ? <Icon name={icon} size={SIZE_ICON[size]} color={accentColor} /> : null;

  return (
    <AnimatedView className={containerClassName} style={pressStyle}>
    <GSButton
      variant={VARIANT_GS[variant]}
      onPress={handlePress}
      onPressIn={() => {
        // Large surfaces need less travel than the standard 0.97
        // (.set(), not .value=: React Compiler treats the assignment as an
        // illegal mutation — Reanimated added get/set for compiler compat)
        scale.set(withTiming(0.98, { duration: 100, easing: EASE_OUT }));
      }}
      onPressOut={() => {
        scale.set(withTiming(1, { duration: DUR.fast, easing: EASE_OUT }));
      }}
      isDisabled={inactive}
      accessibilityState={{ disabled: inactive, busy: loading }}
      className={cn(
        "gap-2 h-auto",
        VARIANT_CONTAINER[variant],
        SIZE_CONTAINER[size],
        disabled && "opacity-45",
        loading && "opacity-70",
        className
      )}
      // Subtle cyan glow under the primary CTA (spec: 0 8–14px …-8px cyan)
      style={
        variant === "primary" && !inactive
          ? {
              shadowColor: colors.brandPrimary,
              shadowOffset: { width: 0, height: 8 },
              shadowOpacity: 0.45,
              shadowRadius: 16,
              elevation: 6,
            }
          : undefined
      }
    >
      {loading ? (
        <View className="py-0.5">
          <Spinner color={accentColor} />
        </View>
      ) : (
        <>
          {!iconTrailing && glyph}
          <ButtonText className={cn(VARIANT_LABEL[variant], SIZE_LABEL[size])}>
            {children}
          </ButtonText>
          {iconTrailing && glyph}
        </>
      )}
    </GSButton>
    </AnimatedView>
  );
}
```

### Card / FeatureCard / HeroGradient

- File: `src/components/ui/card.tsx` (92 lines)
- Description: Card = white/surface panel, 1px hairline, rounded-3xl, p-5 (pressable variant uses PressableScale). FeatureCard = dark vertical hero gradient card (SVG gradient) — the loud surface. HeroGradient = absolute-fill gradient.
- Key props: Card/FeatureCard: className, onPress, children. HeroGradient: angle (vertical|diagonal)

```tsx
import React, { useId } from "react";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";

import { Card as GSCard } from "@/components/ui/card";
import { PressableScale } from "@/src/lib/motion";
import { useColors } from "@/src/theme/colors";
import { View } from "@/src/tw";
import { cn } from "@/src/utils/cn";

type CardProps = {
  className?: string;
  onPress?: () => void;
  children: React.ReactNode;
};

/**
 * Habbito card: white/surface panel, 1px hairline, big soft radius. No
 * top-accent bar, no sharp corners. For the dark gradient "feature" variant
 * (energy budget, active workout, membership) use <FeatureCard>.
 */
export function Card({ className, onPress, children }: CardProps) {
  const classes = cn("bg-surface border border-border rounded-3xl p-5", className);

  if (onPress != null) {
    // No haptic: pressable cards are navigation taps, buzzing every one is noisy
    return (
      <PressableScale onPress={onPress} className={classes} accessibilityRole="button">
        {children}
      </PressableScale>
    );
  }
  return <GSCard className={classes}>{children}</GSCard>;
}

type FeatureCardProps = {
  className?: string;
  onPress?: () => void;
  children: React.ReactNode;
};

/**
 * Dark hero-gradient card — the app's one "loud" surface. Text on it uses
 * on-hero / on-hero-dim; tracks and dividers use hero-track.
 */
export function FeatureCard({ className, onPress, children }: FeatureCardProps) {
  const classes = cn("rounded-3xl p-5 overflow-hidden", className);
  const body = (
    <>
      <HeroGradient />
      {children}
    </>
  );

  if (onPress != null) {
    return (
      <PressableScale onPress={onPress} className={classes} accessibilityRole="button">
        {body}
      </PressableScale>
    );
  }
  return <View className={classes}>{body}</View>;
}

/**
 * Fills its parent with the hero-from → hero-to vertical wash. SVG rather
 * than a CSS gradient: it is the one gradient path proven on native + web in
 * this app, and the gradient id must be unique per instance (several hero
 * surfaces can be mounted at once).
 */
export function HeroGradient({ angle = "vertical" }: { angle?: "vertical" | "diagonal" }) {
  const colors = useColors();
  // useId() emits colons (":r0:"), which are illegal inside url(#…)
  const id = `hero-${useId().replace(/:/g, "")}`;
  const diagonal = angle === "diagonal";
  return (
    <Svg
      width="100%"
      height="100%"
      style={{ position: "absolute", top: 0, left: 0 }}
      preserveAspectRatio="none"
      pointerEvents="none"
    >
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2={diagonal ? "1" : "0"} y2="1">
          <Stop offset="0" stopColor={colors.heroFrom} />
          <Stop offset="1" stopColor={colors.heroTo} />
        </LinearGradient>
      </Defs>
      <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id})`} />
    </Svg>
  );
}
```

### Chip

- File: `src/components/ui/chip.tsx` (69 lines)
- Description: Rounded pill filter/tag; unselected surface+hairline, selected cyan-soft + cyan border + cyan-deep label; 'ai' tone = violet family.
- Key props: label, selected, onPress, icon, tone (default|ai), className

```tsx
import React from "react";

import { Icon, type IconName } from "@/src/components/ui/icon";
import { PressableScale } from "@/src/lib/motion";
import { useColors } from "@/src/theme/colors";
import { Text, View } from "@/src/tw";
import { cn } from "@/src/utils/cn";

type ChipTone = "default" | "ai";

type ChipProps = {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  icon?: IconName;
  /** "ai" paints the violet AI family instead of the neutral/cyan one. */
  tone?: ChipTone;
  className?: string;
};

/**
 * Rounded pill filter/tag. Unselected = surface + hairline; selected = the
 * cyan-soft tint with cyan-deep label (violet-soft/violet for AI).
 */
export function Chip({
  label,
  selected = false,
  onPress,
  icon,
  tone = "default",
  className,
}: ChipProps) {
  const colors = useColors();
  const ai = tone === "ai";

  const container = ai
    ? "bg-brand-accent-soft border border-brand-accent-border"
    : selected
      ? "bg-brand-primary-soft border border-brand-primary"
      : "bg-surface border border-border";

  const labelClass = ai
    ? "text-brand-accent"
    : selected
      ? "text-brand-primary-dark"
      : "text-content-secondary";

  const iconColor = ai
    ? colors.brandAccent
    : selected
      ? colors.brandPrimaryDark
      : colors.contentTertiary;

  return (
    <PressableScale
      onPress={onPress}
      disabled={onPress == null}
      haptic
      accessibilityRole="button"
      accessibilityState={{ selected }}
      className={cn("rounded-full px-3.5 py-2", container, className)}
    >
      <View className="flex-row items-center gap-1.5">
        {icon != null && <Icon name={icon} size={14} color={iconColor} />}
        <Text className={cn("text-sm font-semibold", labelClass)}>{label}</Text>
      </View>
    </PressableScale>
  );
}
```

### SegmentedControl

- File: `src/components/ui/segmented-control.tsx` (86 lines)
- Description: Pill row on a sunken track; active segment = ink fill (brand-light) with canvas-colored label; optional count badges.
- Key props: segments [{key,label,count?}], value, onChange, className

```tsx
import * as Haptics from "expo-haptics";
import React from "react";

import { Pressable, Text, View } from "@/src/tw";
import { cn } from "@/src/utils/cn";

export type Segment = {
  key: string;
  label: string;
  /** Optional count badge shown after the label (hidden when 0). */
  count?: number;
};

/**
 * Habbito segmented control: a pill row on a sunken track. Active = ink fill
 * with canvas-colored label; inactive = transparent + secondary ink.
 */
export function SegmentedControl({
  segments,
  value,
  onChange,
  className,
}: {
  segments: Segment[];
  value: string;
  onChange: (key: string) => void;
  className?: string;
}) {
  return (
    <View
      className={cn(
        "flex-row rounded-full bg-surface-elevated border border-border p-1",
        className,
      )}
    >
      {segments.map((seg) => {
        const active = seg.key === value;
        return (
          <Pressable
            key={seg.key}
            onPress={() => {
              if (!active) {
                Haptics.selectionAsync().catch(() => {});
                onChange(seg.key);
              }
            }}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            className={cn(
              "flex-1 flex-row items-center justify-center gap-1.5 rounded-full py-2.5",
              active && "bg-brand-light",
            )}
          >
            <Text
              className={cn(
                "text-sm font-display-semibold",
                active ? "text-brand-dark" : "text-content-secondary",
              )}
              numberOfLines={1}
            >
              {seg.label}
            </Text>
            {seg.count != null && seg.count > 0 && (
              <View
                className={cn(
                  "min-w-5 items-center rounded-full px-1.5",
                  active ? "bg-hero-track" : "bg-surface",
                )}
              >
                <Text
                  className={cn(
                    "text-xs font-bold",
                    active ? "text-brand-dark" : "text-content-tertiary",
                  )}
                  style={{ fontVariant: ["tabular-nums"] }}
                >
                  {seg.count}
                </Text>
              </View>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}
```

### Icon

- File: `src/components/ui/icon.tsx` (225 lines)
- Description: Single icon surface: name→lucide registry, 1.9 stroke, color defaults to content-primary.
- Key props: name (IconName), size (default 20), color, strokeWidth, fill

```tsx
import {
  Activity,
  Apple,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Award,
  Bed,
  Bell,
  Calendar,
  CalendarDays,
  Camera,
  ChartColumn,
  ChartLine,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Circle,
  CircleAlert,
  Coffee,
  CircleCheck,
  CirclePlay,
  CircleX,
  Clock,
  Droplet,
  Dumbbell,
  Egg,
  Eye,
  EyeOff,
  Flag,
  Flame,
  Gauge,
  Globe,
  Heart,
  Home,
  Image,
  Inbox,
  Info,
  KeyRound,
  Languages,
  ListChecks,
  Lock,
  LogOut,
  Mail,
  Medal,
  MessageCircle,
  Minus,
  Monitor,
  Moon,
  MoreVertical,
  Pause,
  Pencil,
  Percent,
  Pill,
  Play,
  Plus,
  RefreshCw,
  Repeat,
  Ruler,
  Salad,
  Scale,
  Search,
  Settings,
  SlidersHorizontal,
  Smartphone,
  Soup,
  Sparkles,
  Square,
  SquareCheckBig,
  Star,
  Sun,
  Sunrise,
  Target,
  Timer,
  Trash2,
  TrendingDown,
  TrendingUp,
  Trophy,
  User,
  Utensils,
  WifiOff,
  X,
  Zap,
  type LucideIcon,
} from "lucide-react-native";
import React from "react";
import type { StyleProp, ViewStyle } from "react-native";

import { useColors } from "@/src/theme/colors";

/**
 * Single icon surface for the app. lucide-react-native only: rounded caps and
 * joins, 1.9 stroke, `currentColor`-style tinting via the `color` prop.
 * Keeping a name→component registry (rather than importing lucide directly at
 * every call site) means one place enforces the stroke weight and one list to
 * audit when the icon language changes.
 */
const ICONS = {
  // Navigation / structure
  home: Home,
  dumbbell: Dumbbell,
  utensils: Utensils,
  chart: ChartColumn,
  "chart-line": ChartLine,
  user: User,
  settings: Settings,
  sliders: SlidersHorizontal,
  "log-out": LogOut,
  // Actions
  plus: Plus,
  minus: Minus,
  x: X,
  check: Check,
  "chevron-right": ChevronRight,
  "chevron-left": ChevronLeft,
  "chevron-down": ChevronDown,
  "chevron-up": ChevronUp,
  "arrow-left": ArrowLeft,
  "arrow-right": ArrowRight,
  "arrow-up-right": ArrowUpRight,
  "more-vertical": MoreVertical,
  pencil: Pencil,
  trash: Trash2,
  search: Search,
  camera: Camera,
  image: Image,
  play: Play,
  "play-circle": CirclePlay,
  pause: Pause,
  refresh: RefreshCw,
  square: Square,
  "square-check": SquareCheckBig,
  circle: Circle,
  // Training / progress semantics
  flame: Flame,
  sparkles: Sparkles,
  target: Target,
  clock: Clock,
  timer: Timer,
  calendar: Calendar,
  "calendar-days": CalendarDays,
  "trending-up": TrendingUp,
  "trending-down": TrendingDown,
  scale: Scale,
  ruler: Ruler,
  activity: Activity,
  award: Award,
  trophy: Trophy,
  medal: Medal,
  star: Star,
  heart: Heart,
  droplet: Droplet,
  zap: Zap,
  repeat: Repeat,
  percent: Percent,
  gauge: Gauge,
  bed: Bed,
  flag: Flag,
  "list-checks": ListChecks,
  // Nutrition
  salad: Salad,
  apple: Apple,
  soup: Soup,
  egg: Egg,
  coffee: Coffee,
  // System / feedback
  "alert-circle": CircleAlert,
  info: Info,
  "check-circle": CircleCheck,
  "x-circle": CircleX,
  "wifi-off": WifiOff,
  inbox: Inbox,
  moon: Moon,
  sun: Sun,
  sunrise: Sunrise,
  pill: Pill,
  monitor: Monitor,
  smartphone: Smartphone,
  bell: Bell,
  lock: Lock,
  key: KeyRound,
  mail: Mail,
  eye: Eye,
  "eye-off": EyeOff,
  globe: Globe,
  languages: Languages,
  "message-circle": MessageCircle,
} satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof ICONS;

type IconProps = {
  name: IconName;
  size?: number;
  /** Defaults to content-primary. */
  color?: string;
  /** Spec default 1.9; drop to ~1.6 for very large glyphs. */
  strokeWidth?: number;
  /** Only `play` is ever filled. */
  fill?: string;
  style?: StyleProp<ViewStyle>;
};

export function Icon({
  name,
  size = 20,
  color,
  strokeWidth = 1.9,
  fill = "none",
  style,
}: IconProps) {
  const colors = useColors();
  const Glyph = ICONS[name];
  return (
    <Glyph
      size={size}
      color={color ?? colors.contentPrimary}
      strokeWidth={strokeWidth}
      fill={fill}
      style={style}
    />
  );
}
```

### Input

- File: `src/components/ui/input.tsx` (97 lines)
- Description: Labeled text field on gluestack Input: surface bg, rounded-2xl, optional left icon, password eye toggle, error/helper text; lg size for auth.
- Key props: label, error, helper, leftIcon, size (md|lg), secureTextEntry, containerClassName, className, + TextInput props

```tsx
import React, { useState } from "react";
import { useTranslation } from "react-i18next";

import { Input as GSInput, InputField } from "@/components/ui/input";
import { Icon, type IconName } from "@/src/components/ui/icon";
import { useColors } from "@/src/theme/colors";
import { Pressable, Text, TextInput, View } from "@/src/tw";
import { cn } from "@/src/utils/cn";

type InputProps = React.ComponentProps<typeof TextInput> & {
  label?: string;
  error?: string;
  helper?: string;
  containerClassName?: string;
  /** Leading icon inside the field (e.g. mail/lock on auth screens). */
  leftIcon?: IconName;
  /** "lg" = taller field, bigger text/icons (auth screens). */
  size?: "md" | "lg";
};

export function Input({
  label,
  error,
  helper,
  containerClassName,
  className,
  secureTextEntry,
  leftIcon,
  size = "md",
  ...rest
}: InputProps) {
  const colors = useColors();
  const { t } = useTranslation();
  // Password fields get an eye toggle to reveal what was typed
  const [revealed, setRevealed] = useState(false);
  const isSecure = secureTextEntry === true;
  const lg = size === "lg";
  const iconSize = lg ? 21 : 19;

  return (
    <View className={cn("gap-1.5", containerClassName)}>
      {label != null && (
        <Text className="text-sm font-medium text-content-secondary">{label}</Text>
      )}
      <GSInput
        isInvalid={error != null}
        className={cn(
          "bg-surface border-border px-0 min-h-0 shadow-none rounded-2xl",
          error != null && "border-error data-[focus=true]:border-error"
        )}
        // gluestack's tva doesn't reliably let className overrides beat its
        // base styles, so both the horizontal padding and the background are
        // pinned inline. Without the bg pin, gluestack's base `dark:bg-input/30`
        // (a translucent near-white) wins on web and renders a mid-gray box
        // that kills contrast for the muted icons/placeholder.
        style={{ paddingHorizontal: 0, backgroundColor: colors.surface }}
      >
        {leftIcon != null && (
          <View className="justify-center pl-4">
            <Icon name={leftIcon} size={iconSize} color={colors.contentMuted} />
          </View>
        )}
        <InputField
          placeholderTextColor={colors.contentMuted}
          secureTextEntry={isSecure && !revealed}
          className={cn(
            "flex-1 text-content-primary h-auto",
            lg ? "py-5 text-xl" : "py-3 text-base",
            className
          )}
          style={{ paddingLeft: leftIcon != null ? 12 : 24, paddingRight: 24 }}
          {...(rest as React.ComponentProps<typeof InputField>)}
        />
        {isSecure && (
          <Pressable
            onPress={() => setRevealed((v) => !v)}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={t(revealed ? "auth.hidePassword" : "auth.showPassword")}
            className="justify-center pr-4"
          >
            <Icon
              name={revealed ? "eye-off" : "eye"}
              size={iconSize}
              color={colors.contentMuted}
            />
          </Pressable>
        )}
      </GSInput>
      {error != null ? (
        <Text className="text-xs text-error">{error}</Text>
      ) : helper != null ? (
        <Text className="text-xs text-content-muted">{helper}</Text>
      ) : null}
    </View>
  );
}
```

### ProgressBar

- File: `src/components/ui/progress-bar.tsx` (63 lines)
- Description: Capsule bar; fill grows via scaleX (UI thread).
- Key props: value (0..1), height (default 10), color (default cyan), trackColor, className

```tsx
import React, { useEffect } from "react";
import {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { DUR, EASE_OUT } from "@/src/lib/motion";
import { useColors } from "@/src/theme/colors";
import { View } from "@/src/tw";
import { AnimatedView } from "@/src/tw/animated";
import { cn } from "@/src/utils/cn";

type ProgressBarProps = {
  /** 0..1; clamped. */
  value: number;
  /** Track + fill height in px. */
  height?: number;
  /** Fill color; defaults to cyan. */
  color?: string;
  /** Track color; defaults to the sunken surface (use hero-track on dark cards). */
  trackColor?: string;
  className?: string;
};

/**
 * Capsule progress bar — the app's one bar shape. Grows from the left via
 * scaleX so the animation stays on the UI thread.
 */
export function ProgressBar({
  value,
  height = 10,
  color,
  trackColor,
  className,
}: ProgressBarProps) {
  const colors = useColors();
  const frac = Math.min(1, Math.max(0, value));
  const grow = useSharedValue(0);

  useEffect(() => {
    grow.set(withTiming(frac, { duration: DUR.slow * 2, easing: EASE_OUT }));
  }, [frac, grow]);

  const fillStyle = useAnimatedStyle(() => ({
    transform: [{ scaleX: grow.value }],
  }));

  return (
    <View
      className={cn("w-full overflow-hidden rounded-full", className)}
      style={{ height, backgroundColor: trackColor ?? colors.surfaceElevated }}
    >
      <AnimatedView
        className="h-full w-full rounded-full"
        style={[
          { backgroundColor: color ?? colors.brandPrimary, transformOrigin: "left" },
          fillStyle,
        ]}
      />
    </View>
  );
}
```

### SectionHeader

- File: `src/components/ui/section-header.tsx` (26 lines)
- Description: Schibsted 19px section title + quiet cyan-deep 'See all' action link (used on Home).
- Key props: title, actionLabel, onAction, className

```tsx
import React from "react";

import { DisplayText } from "@/src/components/ui/typography";
import { Pressable, Text, View } from "@/src/tw";
import { cn } from "@/src/utils/cn";

type SectionHeaderProps = {
  title: string;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
};

/** Schibsted 19 title + a quiet cyan-deep action link. */
export function SectionHeader({ title, actionLabel, onAction, className }: SectionHeaderProps) {
  return (
    <View className={cn("flex-row items-center justify-between", className)}>
      <DisplayText size={19}>{title}</DisplayText>
      {actionLabel != null && onAction != null && (
        <Pressable onPress={onAction} accessibilityRole="button" hitSlop={8}>
          <Text className="text-sm font-semibold text-brand-primary-dark">{actionLabel}</Text>
        </Pressable>
      )}
    </View>
  );
}
```

### FAB

- File: `src/components/ui/fab.tsx` (56 lines)
- Description: Cyan pill floating action button (icon + short label) with cyan glow; sits above the floating dock (DOCK_CLEARANCE + safe area).
- Key props: icon (default plus), label, onPress, accessibilityLabel

```tsx
import React from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { DOCK_CLEARANCE } from "@/src/components/floating-tab-bar";
import { Icon, type IconName } from "@/src/components/ui/icon";
import { exit, pop, PressableScale } from "@/src/lib/motion";
import { useColors } from "@/src/theme/colors";
import { Text, View } from "@/src/tw";

type FABProps = {
  icon?: IconName;
  /** Short verb shown beside the icon ("New", "Log food"). */
  label?: string;
  onPress: () => void;
  accessibilityLabel: string;
};

/**
 * Habbito FAB: cyan pill (icon + short label), full radius, cyan glow.
 * Sits above the floating dock, so the bottom offset clears both it and the
 * safe area.
 */
export function FAB({ icon = "plus", label, onPress, accessibilityLabel }: FABProps) {
  const colors = useColors();
  const insets = useSafeAreaInsets();

  return (
    <PressableScale
      onPress={onPress}
      haptic
      scaleTo={0.94}
      entering={pop().delay(200)}
      exiting={exit()}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      className="absolute"
      style={{ bottom: DOCK_CLEARANCE + insets.bottom, right: 20 }}
    >
      <View
        className="flex-row items-center gap-1.5 rounded-full bg-brand-primary px-5 h-14"
        style={{
          shadowColor: colors.brandPrimary,
          shadowOffset: { width: 0, height: 10 },
          shadowOpacity: 0.5,
          shadowRadius: 20,
          elevation: 10,
        }}
      >
        <Icon name={icon} size={22} color={colors.onAccent} strokeWidth={2.2} />
        {label != null && (
          <Text className="font-display text-base text-on-accent">{label}</Text>
        )}
      </View>
    </PressableScale>
  );
}
```

### ConfirmDialog

- File: `src/components/ui/dialog.tsx` (77 lines)
- Description: Confirm/cancel alert dialog on gluestack AlertDialog; destructive variant uses the soft-red button + warning haptic.
- Key props: visible, title, message, confirmLabel, cancelLabel, destructive, onConfirm, onClose

```tsx
import * as Haptics from "expo-haptics";
import React, { useEffect } from "react";
import { useTranslation } from "react-i18next";

import {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogBody,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
} from "@/components/ui/alert-dialog";
import { Text, View } from "@/src/tw";

import { Button } from "./button";

type ConfirmDialogProps = {
  visible: boolean;
  title: string;
  message?: string;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onClose: () => void;
};

export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel,
  cancelLabel,
  destructive = false,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  const { t } = useTranslation();

  useEffect(() => {
    if (visible && destructive) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
    }
  }, [visible, destructive]);

  return (
    <AlertDialog isOpen={visible} onClose={onClose} size="md">
      <AlertDialogBackdrop />
      <AlertDialogContent className="bg-surface border-border rounded-3xl gap-2">
        <AlertDialogHeader>
          <Text className="text-lg font-semibold text-content-primary">{title}</Text>
        </AlertDialogHeader>
        {message != null && (
          <AlertDialogBody>
            <Text className="text-base text-content-secondary">{message}</Text>
          </AlertDialogBody>
        )}
        <AlertDialogFooter className="mt-4">
          <View className="flex-1">
            <Button variant="secondary" onPress={onClose} className="w-full">
              {cancelLabel ?? t("common.cancel")}
            </Button>
          </View>
          <View className="flex-1">
            <Button
              variant={destructive ? "destructive" : "primary"}
              onPress={onConfirm}
              className="w-full"
            >
              {confirmLabel}
            </Button>
          </View>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
```

### SelectField

- File: `src/components/ui/select-field.tsx` (84 lines)
- Description: Short-list select: surface trigger + chevron, gluestack actionsheet-style bottom sheet with options.
- Key props: label, placeholder, value, options [{label,value}], onChange, helper, containerClassName

```tsx
import React from "react";

import {
  Select,
  SelectBackdrop,
  SelectContent,
  SelectDragIndicator,
  SelectDragIndicatorWrapper,
  SelectInput,
  SelectItem,
  SelectPortal,
  SelectTrigger,
} from "@/components/ui/select";
import { useColors } from "@/src/theme/colors";
import { Text, View } from "@/src/tw";
import { cn } from "@/src/utils/cn";
import { Icon } from "@/src/components/ui/icon";

export type SelectFieldOption = { label: string; value: string };

type SelectFieldProps = {
  label?: string;
  placeholder?: string;
  value: string | null;
  options: SelectFieldOption[];
  onChange: (value: string) => void;
  helper?: string;
  containerClassName?: string;
};

export function SelectField({
  label,
  placeholder,
  value,
  options,
  onChange,
  helper,
  containerClassName,
}: SelectFieldProps) {
  const colors = useColors();
  const selected = options.find((o) => o.value === value);

  return (
    <View className={cn("gap-1.5", containerClassName)}>
      {label != null && (
        <Text className="text-sm font-medium text-content-secondary">{label}</Text>
      )}
      <Select
        selectedValue={value ?? undefined}
        initialLabel={selected?.label}
        onValueChange={onChange}
      >
        <SelectTrigger
          className="bg-surface border-border rounded-xl flex-row items-center justify-between min-h-0 h-auto py-3"
          style={{ paddingHorizontal: 24 }}
        >
          <SelectInput
            placeholder={placeholder}
            className="flex-1 p-0 text-base text-content-primary"
            placeholderTextColor={colors.contentMuted}
          />
          <Icon name="chevron-down" size={18} color={colors.contentMuted} />
        </SelectTrigger>
        <SelectPortal>
          <SelectBackdrop />
          <SelectContent className="bg-surface border-border rounded-t-3xl pb-8">
            <SelectDragIndicatorWrapper>
              <SelectDragIndicator className="bg-surface-elevated" />
            </SelectDragIndicatorWrapper>
            {options.map((option) => (
              <SelectItem
                key={option.value}
                label={option.label}
                value={option.value}
                className="rounded-xl"
              />
            ))}
          </SelectContent>
        </SelectPortal>
      </Select>
      {helper != null && <Text className="text-xs text-content-tertiary">{helper}</Text>}
    </View>
  );
}
```

### SearchableSelectField

- File: `src/components/ui/searchable-select.tsx` (207 lines)
- Description: Long-list select (exercise catalog): trigger opens a full-screen modal with search box + virtualized list, accent-insensitive search.
- Key props: label, title, placeholder, searchPlaceholder, emptyText, value, options [{label,value,sublabel?}], onChange, helper

```tsx
import React, { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { FlatList, Modal } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useColors } from "@/src/theme/colors";
import { Pressable, Text, TextInput, View } from "@/src/tw";
import { cn } from "@/src/utils/cn";
import { Icon } from "@/src/components/ui/icon";

export type SearchableSelectOption = {
  label: string;
  value: string;
  /** Secondary line under the label (e.g. muscle group). Also searched. */
  sublabel?: string;
};

type SearchableSelectFieldProps = {
  label?: string;
  /** Picker header title; falls back to `label`, then `placeholder`. */
  title?: string;
  placeholder?: string;
  searchPlaceholder?: string;
  /** Shown when the search matches nothing. */
  emptyText?: string;
  value: string | null;
  options: SearchableSelectOption[];
  onChange: (value: string) => void;
  helper?: string;
  containerClassName?: string;
};

// Case- and accent-insensitive ("prés" matches "press", "PRESS", "prêss").
const fold = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase();

/**
 * Select for long option lists (e.g. the exercise catalog): a full-screen
 * modal with a search box over a virtualized list, instead of cramming
 * hundreds of rows into gluestack's actionsheet. For short static lists,
 * SelectField remains the right choice.
 */
export function SearchableSelectField({
  label,
  title,
  placeholder,
  searchPlaceholder,
  emptyText,
  value,
  options,
  onChange,
  helper,
  containerClassName,
}: SearchableSelectFieldProps) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const selected = options.find((o) => o.value === value);

  const filtered = useMemo(() => {
    const q = fold(query.trim());
    if (!q) return options;
    return options.filter((o) => fold(`${o.label} ${o.sublabel ?? ""}`).includes(q));
  }, [options, query]);

  const openPicker = () => {
    setQuery("");
    // Deferred one tick: on web the modal would otherwise mount mid-gesture
    // and the tail of the same click would land on (and select) whichever
    // row renders under the pointer.
    setTimeout(() => setOpen(true), 0);
  };

  const pick = (v: string) => {
    onChange(v);
    setOpen(false);
  };

  return (
    <View className={cn("gap-1.5", containerClassName)}>
      {label != null && (
        <Text className="text-sm font-medium text-content-secondary">{label}</Text>
      )}

      <Pressable
        onPress={openPicker}
        accessibilityRole="button"
        className="bg-surface border border-border rounded-xl flex-row items-center gap-2 py-3"
        style={{ paddingHorizontal: 24 }}
      >
        <Text
          className={cn(
            "flex-1 text-base",
            selected != null ? "text-content-primary" : "text-content-muted",
          )}
          numberOfLines={1}
        >
          {selected?.label ?? placeholder}
        </Text>
        <Icon name="chevron-down" size={18} color={colors.contentMuted} />
      </Pressable>

      {helper != null && <Text className="text-xs text-content-tertiary">{helper}</Text>}

      <Modal
        visible={open}
        animationType="slide"
        onRequestClose={() => setOpen(false)}
        statusBarTranslucent
      >
        <View className="flex-1 bg-brand-dark" style={{ paddingTop: insets.top }}>
          <View className="flex-row items-center gap-3 px-4 py-3">
            <Text className="flex-1 text-lg font-semibold text-content-primary">
              {title ?? label ?? placeholder}
            </Text>
            <Pressable
              onPress={() => setOpen(false)}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={t("common.close")}
            >
              <Icon name="x" size={26} color={colors.contentPrimary} />
            </Pressable>
          </View>

          <View className="mx-4 mb-2 flex-row items-center gap-2 bg-surface border border-border rounded-xl px-4">
            <Icon name="search" size={18} color={colors.contentMuted} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder={searchPlaceholder}
              placeholderTextColor={colors.contentMuted}
              className="flex-1 py-3 text-base text-content-primary"
              autoCorrect={false}
              autoCapitalize="none"
              returnKeyType="search"
            />
            {query.length > 0 && (
              <Pressable
                onPress={() => setQuery("")}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel={t("common.close")}
              >
                <Icon name="x-circle" size={18} color={colors.contentMuted} />
              </Pressable>
            )}
          </View>

          <FlatList
            style={{ flex: 1 }}
            data={filtered}
            keyExtractor={(o) => o.value}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            contentContainerStyle={{ paddingBottom: insets.bottom + 16 }}
            ListEmptyComponent={
              emptyText != null ? (
                <Text className="text-center text-content-tertiary px-6 py-10">
                  {emptyText}
                </Text>
              ) : null
            }
            renderItem={({ item }) => {
              const isSelected = item.value === value;
              return (
                <Pressable
                  onPress={() => pick(item.value)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  className="flex-row items-center gap-3 px-6 py-3.5 border-b border-border active:opacity-70"
                >
                  <View className="flex-1">
                    <Text
                      className={cn(
                        "text-base",
                        isSelected
                          ? "text-brand-accent font-semibold"
                          : "text-content-primary",
                      )}
                    >
                      {item.label}
                    </Text>
                    {item.sublabel != null && (
                      <Text className="text-content-tertiary text-sm mt-0.5">
                        {item.sublabel}
                      </Text>
                    )}
                  </View>
                  {isSelected && (
                    <Icon name="check" size={20} color={colors.brandAccent} />
                  )}
                </Pressable>
              );
            }}
          />
        </View>
      </Modal>
    </View>
  );
}
```

### Spinner / LoadingBlock

- File: `src/components/ui/spinner.tsx` (30 lines)
- Description: Cyan activity spinner; LoadingBlock = centered large spinner + optional label.
- Key props: Spinner: size (small|large), color. LoadingBlock: label, className

```tsx
import React from "react";

import { Spinner as GSSpinner } from "@/components/ui/spinner";
import { useColors } from "@/src/theme/colors";
import { Text, View } from "@/src/tw";
import { cn } from "@/src/utils/cn";

type SpinnerProps = {
  size?: "small" | "large";
  color?: string;
};

export function Spinner({ size = "small", color }: SpinnerProps) {
  const colors = useColors();
  return <GSSpinner size={size} color={color ?? colors.brandPrimary} />;
}

type LoadingBlockProps = {
  label?: string;
  className?: string;
};

export function LoadingBlock({ label, className }: LoadingBlockProps) {
  return (
    <View className={cn("flex-1 items-center justify-center gap-3 py-16", className)}>
      <Spinner size="large" />
      {label != null && <Text className="text-sm text-content-tertiary">{label}</Text>}
    </View>
  );
}
```

### ToastProvider / useToast

- File: `src/components/ui/toast.tsx` (117 lines)
- Description: Top-anchored toast: surface card with 4px colored left accent bar + status icon; haptic per type; 3s auto-dismiss.
- Key props: useToast().show({ type: success|error|info, message })

```tsx
import * as Haptics from "expo-haptics";
import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from "react";
import { Pressable as RNPressable, StyleSheet } from "react-native";
import Animated, { FadeInUp, FadeOutUp } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useColors, type PaletteColor } from "@/src/theme/colors";
import { Text, View } from "@/src/tw";
import { Icon, type IconName } from "@/src/components/ui/icon";

const TOAST_MS = 3000;

export type ToastType = "success" | "error" | "info";

type ToastOptions = { type: ToastType; message: string };
type ToastItem = ToastOptions & { id: number };

const ICONS: Record<ToastType, IconName> = {
  success: "check-circle",
  error: "alert-circle",
  info: "info",
};

const ICON_COLORS: Record<ToastType, PaletteColor> = {
  success: "success",
  error: "error",
  info: "info",
};

const ACCENT_CLASS: Record<ToastType, string> = {
  success: "bg-success",
  error: "bg-error",
  info: "bg-info",
};

const ToastContext = createContext<{ show: (opts: ToastOptions) => void } | null>(null);

export function useToast() {
  const ctx = useContext(ToastContext);
  if (ctx == null) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return ctx;
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  const colors = useColors();
  const [toast, setToast] = useState<ToastItem | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const nextId = useRef(0);

  const dismiss = useCallback(() => {
    if (timer.current != null) clearTimeout(timer.current);
    timer.current = null;
    setToast(null);
  }, []);

  const show = useCallback(
    ({ type, message }: ToastOptions) => {
      if (timer.current != null) clearTimeout(timer.current);
      nextId.current += 1;
      setToast({ id: nextId.current, type, message });
      timer.current = setTimeout(dismiss, TOAST_MS);
      const feedback =
        type === "success"
          ? Haptics.NotificationFeedbackType.Success
          : type === "error"
            ? Haptics.NotificationFeedbackType.Error
            : null;
      if (feedback != null) {
        Haptics.notificationAsync(feedback).catch(() => {});
      }
    },
    [dismiss]
  );

  const value = useMemo(() => ({ show }), [show]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <View
        pointerEvents="box-none"
        style={[StyleSheet.absoluteFill, { top: insets.top + 8 }]}
      >
        {toast != null && (
          <Animated.View
            key={toast.id}
            entering={FadeInUp.duration(200)}
            exiting={FadeOutUp.duration(150)}
          >
            <RNPressable onPress={dismiss} style={{ marginHorizontal: 16 }}>
              <View className="flex-row items-center gap-3 bg-surface border border-border rounded-2xl px-4 py-3 overflow-hidden">
                <View
                  className={ACCENT_CLASS[toast.type]}
                  style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 4 }}
                />
                <Icon name={ICONS[toast.type]} size={22} color={colors[ICON_COLORS[toast.type]]} />
                <Text className="flex-1 text-sm font-medium text-content-primary">
                  {toast.message}
                </Text>
              </View>
            </RNPressable>
          </Animated.View>
        )}
      </View>
    </ToastContext.Provider>
  );
}
```

### ErrorState

- File: `src/components/ui/error-state.tsx` (36 lines)
- Description: Centered error block: soft-red circle with wifi-off icon, title, message, secondary Retry button.
- Key props: message, onRetry

```tsx
import React from "react";
import { useTranslation } from "react-i18next";

import { enter } from "@/src/lib/motion";
import { useColors } from "@/src/theme/colors";
import { Text, View } from "@/src/tw";
import { AnimatedView } from "@/src/tw/animated";

import { Button } from "./button";
import { Icon } from "@/src/components/ui/icon";

type ErrorStateProps = {
  message?: string;
  onRetry: () => void;
};

export function ErrorState({ message, onRetry }: ErrorStateProps) {
  const colors = useColors();
  const { t } = useTranslation();
  return (
    <AnimatedView entering={enter()} className="items-center justify-center gap-3 py-20">
      <View className="h-16 w-16 items-center justify-center rounded-full bg-error-soft">
        <Icon name="wifi-off" size={30} color={colors.error} />
      </View>
      <Text className="text-lg font-semibold text-content-primary text-center">
        {t("common.somethingWentWrong")}
      </Text>
      <Text className="text-sm text-content-tertiary text-center px-6">
        {message ?? t("common.couldNotLoadData")}
      </Text>
      <Button variant="secondary" onPress={onRetry} className="mt-2">
        {t("common.retry")}
      </Button>
    </AnimatedView>
  );
}
```

### Badge (unused)

- File: `src/components/ui/badge.tsx` (49 lines)
- Description: Tinted pill with icon + 12px semibold label (ai/streak/schedule/trend variants). Not currently used by any screen.
- Key props: variant, children, icon, className

```tsx
import React from "react";

import { Icon, type IconName } from "@/src/components/ui/icon";
import { useColors, type Palette } from "@/src/theme/colors";
import { Text, View } from "@/src/tw";
import { cn } from "@/src/utils/cn";

export type BadgeVariant = "ai" | "schedule" | "streak" | "trend-up" | "trend-down" | "accent";

// Tinted pill + colored label. AI is the violet family; cyan-accented
// variants use cyan-deep as the foreground so they stay readable on light.
const VARIANT: Record<
  BadgeVariant,
  { color: keyof Palette; bg: keyof Palette; icon?: IconName }
> = {
  ai: { color: "brandAccent", bg: "brandAccentSoft", icon: "sparkles" },
  streak: { color: "brandPrimaryDark", bg: "brandPrimarySoft", icon: "flame" },
  schedule: { color: "brandPrimaryDark", bg: "brandPrimarySoft" },
  "trend-up": { color: "success", bg: "successSoft", icon: "trending-up" },
  "trend-down": { color: "success", bg: "successSoft", icon: "trending-down" },
  accent: { color: "brandPrimaryDark", bg: "brandPrimarySoft" },
};

type BadgeProps = {
  variant: BadgeVariant;
  children: string;
  /** Override the variant's default leading icon (null hides it). */
  icon?: IconName | null;
  className?: string;
};

/** Habbito badge: rounded pill, tinted fill, 12px semibold label. */
export function Badge({ variant, children, icon, className }: BadgeProps) {
  const colors = useColors();
  const spec = VARIANT[variant];
  const iconName = icon === null ? undefined : (icon ?? spec.icon);

  return (
    <View
      className={cn("flex-row items-center gap-1 self-start rounded-full", className)}
      style={{ backgroundColor: colors[spec.bg], paddingHorizontal: 10, paddingVertical: 5 }}
    >
      {iconName != null && <Icon name={iconName} size={13} color={colors[spec.color]} />}
      <Text className="text-xs font-semibold" style={{ color: colors[spec.color] }}>
        {children}
      </Text>
    </View>
  );
}
```

---

## 3. Shared app-level components reused across screens (`src/components/`)

(Page-specific components — progress cards, nutrition views, workout carousel, AI plan card, etc. — are listed per page in `pages.md`. Layout chrome — floating tab bar, brand mark, offline banner, rest timer bar — is in `layouts.md`.)

### StatCard

- File: `src/components/stat-card.tsx` (80 lines)
- Description: KPI tile: caption + sunken icon chip + Schibsted numeral; compact variant for 3-up rows. Used on Home (week streak / workouts) and Progress history.
- Key props: label, value, unit, color, icon, onPress, compact

```tsx
import React from "react";

import { Card, DisplayText } from "@/src/components/ui";
import { Icon, type IconName } from "@/src/components/ui/icon";
import { PressableScale } from "@/src/lib/motion";
import { useColors } from "@/src/theme/colors";
import { Text, View } from "@/src/tw";

type Props = {
  label: string;
  value: number | string;
  unit?: string;
  color?: string;
  icon?: IconName;
  /** Makes the card tappable (e.g. deep-link to the metric's source screen). */
  onPress?: () => void;
  /** Tighter layout for 3-up rows: icon+label stacked over the value. */
  compact?: boolean;
};

/** KPI tile — sunken icon chip, Hanken caption, Schibsted numeral. */
export function StatCard({
  label,
  value,
  unit,
  color,
  icon,
  onPress,
  compact = false,
}: Props) {
  const colors = useColors();
  const iconColor = color ?? colors.brandPrimaryDark;
  const card = compact ? (
    <Card className="flex-1 gap-1.5 px-3.5 py-3.5">
      <View className="flex-row items-center gap-1.5">
        {icon != null && <Icon name={icon} size={14} color={iconColor} />}
        <Text className="text-xs text-content-tertiary flex-1" numberOfLines={1}>
          {label}
        </Text>
      </View>
      <View className="flex-row items-baseline gap-1">
        <DisplayText size={20} tabular numberOfLines={1} adjustsFontSizeToFit>
          {value}
        </DisplayText>
        {unit != null && <Text className="text-2xs text-content-tertiary">{unit}</Text>}
      </View>
    </Card>
  ) : (
    <Card className="flex-1 gap-2.5">
      <View className="flex-row items-center justify-between">
        <Text className="text-sm text-content-tertiary flex-1" numberOfLines={1}>
          {label}
        </Text>
        {icon != null && (
          <View className="h-9 w-9 items-center justify-center rounded-2xl bg-surface-elevated">
            <Icon name={icon} size={17} color={iconColor} />
          </View>
        )}
      </View>
      <View className="flex-row items-baseline gap-1">
        <DisplayText size={24} tabular>
          {value}
        </DisplayText>
        {unit != null && <Text className="text-xs text-content-tertiary">{unit}</Text>}
      </View>
    </Card>
  );

  if (onPress == null) return card;
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      className="flex-1"
    >
      {card}
    </PressableScale>
  );
}
```

### EmptyState

- File: `src/components/empty-state.tsx` (44 lines)
- Description: Centered empty block: rounded icon tile, Schibsted title, subtitle, optional primary CTA. Used on Routines, Progress history.
- Key props: title, subtitle, actionLabel, onAction, icon (default inbox)

```tsx
import React from "react";

import { Button, DisplayText } from "@/src/components/ui";
import { enter } from "@/src/lib/motion";
import { useColors } from "@/src/theme/colors";
import { Text, View } from "@/src/tw";
import { AnimatedView } from "@/src/tw/animated";
import { Icon, type IconName } from "@/src/components/ui/icon";

type Props = {
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onAction?: () => void;
  icon?: IconName;
};

export function EmptyState({
  title,
  subtitle,
  actionLabel,
  onAction,
  icon = "inbox",
}: Props) {
  const colors = useColors();
  return (
    <AnimatedView entering={enter()} className="items-center justify-center py-20 gap-3">
      <View className="h-16 w-16 items-center justify-center rounded-3xl bg-surface border border-border">
        <Icon name={icon} size={28} color={colors.contentTertiary} />
      </View>
      <DisplayText size={19} className="text-center">
        {title}
      </DisplayText>
      {subtitle != null && (
        <Text className="text-sm text-content-tertiary text-center px-6">{subtitle}</Text>
      )}
      {actionLabel != null && onAction != null && (
        <Button onPress={onAction} className="mt-2">
          {actionLabel}
        </Button>
      )}
    </AnimatedView>
  );
}
```

### Ring

- File: `src/components/progress/ring.tsx` (61 lines)
- Description: SVG progress ring with centered children (calorie ring on Nutrition, compliance ring on Progress hero).
- Key props: frac (0..1), size, strokeWidth, color, trackColor, children

```tsx
import React from "react";
import Svg, { Circle } from "react-native-svg";

import { View } from "@/src/tw";

type RingProps = {
  size?: number;
  strokeWidth?: number;
  /** 0..1, clamped */
  frac: number;
  color: string;
  trackColor: string;
  children?: React.ReactNode;
};

// Compliance ring. SVG because NativeWind can't draw arcs; colors come in as
// props from useColors() so both schemes work.
export function Ring({
  size = 88,
  strokeWidth = 8,
  frac,
  color,
  trackColor,
  children,
}: RingProps) {
  const r = (size - strokeWidth) / 2;
  const c = size / 2;
  const circumference = 2 * Math.PI * r;
  const clamped = Math.min(1, Math.max(0, frac));

  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size}>
        <Circle
          cx={c}
          cy={c}
          r={r}
          stroke={trackColor}
          strokeWidth={strokeWidth}
          fill="none"
        />
        {clamped > 0 && (
          <Circle
            cx={c}
            cy={c}
            r={r}
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            fill="none"
            strokeDasharray={`${circumference * clamped} ${circumference}`}
            transform={`rotate(-90 ${c} ${c})`}
          />
        )}
      </Svg>
      <View className="absolute inset-0 items-center justify-center">
        {children}
      </View>
    </View>
  );
}
```

### RoutineCard

- File: `src/components/routine-card.tsx` (94 lines)
- Description: Routine list row: 68px rounded photo thumb, Schibsted name, description, Coach/AI/day pills, chevron; delete button overlaid top-right.
- Key props: routine, onPress, onDelete, readOnly

```tsx
import { Image } from "expo-image";
import React from "react";
import { useTranslation } from "react-i18next";

import { Card, DisplayText } from "@/src/components/ui";
import { Icon } from "@/src/components/ui/icon";
import { useColors } from "@/src/theme/colors";
import { Pressable, Text, View } from "@/src/tw";
import type { Routine } from "@/src/types/database";
import { dayLabel } from "@/src/utils/day-label";
import { getRoutineImage } from "@/src/utils/routine-image";

type Props = {
  routine: Routine;
  onPress: () => void;
  // Coach-assigned routines are read-only: no delete, shown with a "Coach" badge.
  onDelete?: () => void;
  readOnly?: boolean;
};

export function RoutineCard({ routine, onPress, onDelete, readOnly = false }: Props) {
  const colors = useColors();
  const { t } = useTranslation();
  const day = dayLabel(routine.day_of_week, t);

  const canDelete = !readOnly && onDelete != null;

  // The whole card is pressable (navigates), and delete is its own pressable.
  // On web both render as <button>; nesting one inside the other is invalid
  // HTML, so the browser re-parents the inner button and the card jumps
  // sideways on re-render. Keep the delete control OUTSIDE the card as an
  // absolute sibling overlaid top-right; `pr-8` reserves room so text clears it.
  return (
    <View>
      <Card onPress={onPress} className="p-3.5">
        <View className="flex-row items-center gap-3.5">
          <Image
            source={getRoutineImage(routine.name)}
            style={{ width: 68, height: 68, borderRadius: 16 }}
            contentFit="cover"
            transition={200}
          />
          <View className={`flex-1 gap-1 ${canDelete ? "pr-8" : ""}`}>
            <DisplayText size={17} numberOfLines={1}>
              {routine.name}
            </DisplayText>
            {routine.description != null && routine.description.length > 0 && (
              <Text className="text-sm text-content-tertiary" numberOfLines={1}>
                {routine.description}
              </Text>
            )}
            <View className="flex-row items-center gap-2 mt-1">
              {readOnly && (
                <View className="self-start flex-row items-center gap-1 bg-brand-primary rounded-full px-2.5 py-1">
                  <Icon name="award" size={12} color={colors.onAccent} />
                  <Text className="text-xs font-semibold text-on-accent">
                    {t("coach.badge")}
                  </Text>
                </View>
              )}
              {/* Provenance: AI-generated plans get the violet accent badge
                  (rows without the migrated column just show nothing). */}
              {!readOnly && routine.source === "ai" && (
                <View className="self-start flex-row items-center gap-1 bg-brand-accent-soft rounded-full px-2.5 py-1">
                  <Icon name="sparkles" size={12} color={colors.brandAccent} />
                  <Text className="text-xs font-semibold text-brand-accent">
                    {t("routines.aiBadge")}
                  </Text>
                </View>
              )}
              {day != null && (
                <View className="self-start bg-brand-primary-soft rounded-full px-3 py-1">
                  <Text className="text-xs font-semibold text-brand-primary-dark">{day}</Text>
                </View>
              )}
            </View>
          </View>
          <Icon name="chevron-right" size={20} color={colors.contentMuted} />
        </View>
      </Card>
      {canDelete && (
        <Pressable
          onPress={onDelete}
          className="absolute right-2.5 top-2.5 p-2"
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={t("routines.deleteRoutine")}
        >
          <Icon name="trash" size={17} color={colors.contentMuted} />
        </Pressable>
      )}
    </View>
  );
}
```

### MembershipCard

- File: `src/components/membership-card.tsx` (106 lines)
- Description: Dark FeatureCard showing membership plan, status pill (cyan active / red expired / amber paused) and expiry line. Used via CoachSection on Profile + Settings.
- Key props: membership (Membership | null)

```tsx
import React from "react";
import { useTranslation } from "react-i18next";

import { CapsLabel, DisplayText, FeatureCard } from "@/src/components/ui";
import { Icon } from "@/src/components/ui/icon";
import { useColors } from "@/src/theme/colors";
import { Text, View } from "@/src/tw";
import type { Membership, MembershipStatus } from "@/src/types/database";

type Props = { membership: Membership | null };

function daysUntil(dateStr: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(`${dateStr}T00:00:00`);
  return Math.round((target.getTime() - today.getTime()) / 86_400_000);
}

/** The membership panel — a dark feature card, cyan pill for a live plan. */
export function MembershipCard({ membership }: Props) {
  const colors = useColors();
  const { t, i18n } = useTranslation();

  // Only an active plan gets the cyan treatment; everything else is a
  // muted state pill so the card never celebrates a lapsed membership.
  const statusColor: Record<MembershipStatus, string> = {
    active: colors.brandPrimary,
    expired: colors.error,
    paused: colors.warning,
    cancelled: colors.heroTrack,
  };

  if (membership == null) {
    return (
      <FeatureCard className="gap-1.5">
        <View className="flex-row items-center gap-2">
          <Icon name="sparkles" size={16} color={colors.brandPrimary} />
          <CapsLabel size={10} className="text-on-hero-dim">
            {t("coach.membership")}
          </CapsLabel>
        </View>
        <Text className="text-sm text-on-hero-dim">{t("coach.noMembership")}</Text>
      </FeatureCard>
    );
  }

  const locale = i18n.language === "es" ? "es-ES" : "en-US";
  const fmtDate = (s: string) =>
    new Date(`${s}T00:00:00`).toLocaleDateString(locale, {
      day: "numeric",
      month: "short",
      year: "numeric",
    });

  let expiryLine: string | null = null;
  let warn = false;
  if (membership.expires_at != null) {
    const dLeft = daysUntil(membership.expires_at);
    if (membership.status === "expired" || dLeft < 0) {
      expiryLine = t("coach.expiredOn", { date: fmtDate(membership.expires_at) });
      warn = true;
    } else if (dLeft <= 7) {
      expiryLine = t("coach.expiresInDays", { count: dLeft });
      warn = true;
    } else {
      expiryLine = t("coach.expiresOn", { date: fmtDate(membership.expires_at) });
    }
  }

  const pill = statusColor[membership.status];
  const onPill = membership.status === "cancelled" ? colors.onHero : colors.onAccent;

  return (
    <FeatureCard className="gap-2">
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center gap-2">
          <Icon name="sparkles" size={16} color={colors.brandPrimary} />
          <CapsLabel size={10} className="text-on-hero-dim">
            {t("coach.membership")}
          </CapsLabel>
        </View>
        <View className="rounded-full px-2.5 py-1" style={{ backgroundColor: pill }}>
          <Text className="text-xs font-bold" style={{ color: onPill }}>
            {t(`coach.membershipStatus_${membership.status}`)}
          </Text>
        </View>
      </View>

      {membership.plan_name != null && membership.plan_name !== "" && (
        <DisplayText size={22} className="text-on-hero">
          {membership.plan_name}
        </DisplayText>
      )}

      {expiryLine != null && (
        <Text
          className="text-sm"
          style={{ color: warn ? colors.warning : colors.onHeroDim }}
        >
          {expiryLine}
        </Text>
      )}
      {warn && <Text className="text-xs text-on-hero-dim">{t("coach.renewHint")}</Text>}
    </FeatureCard>
  );
}
```

---

## 4. gluestack-ui v5 base components actually used (`components/ui/`)

Only the gluestack components that the app imports are included: `button`, `card`, `input`, `spinner`, `select` (wrapped by the primitives above), and `alert-dialog` + `actionsheet` (also imported directly by screens: Home menu uses Actionsheet; Routine detail and AI plan card use AlertDialog). Unused gluestack components in the folder (badge, box, center, fab, heading, hstack, vstack, pressable, text, toast) are skipped. Note: the app wrappers override most gluestack styling with className/inline styles.

### gluestack Button / ButtonText / ButtonSpinner / ButtonIcon / ButtonGroup

- File: `components/ui/button/index.tsx` (255 lines)
- Description: tva-styled gluestack button (variants default|outline|secondary|ghost|destructive|link). Wrapped by src/components/ui/button.tsx.
- Key props: variant, size, isDisabled, className

```tsx
'use client';
import { createButton } from '@gluestack-ui/core/button/creator';
import { UIIcon } from '@gluestack-ui/core/icon/creator';
import {
  tva,
  useStyleContext,
  withStyleContext,
  type VariantProps,
} from '@gluestack-ui/utils/nativewind-utils';
import { styled } from 'nativewind';
import React from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
const SCOPE = 'BUTTON';
const Root = withStyleContext(Pressable, SCOPE);
const StyledUIIcon = styled(UIIcon, {
  className: "style",
});
const UIButton = createButton({
  Root: Root,
  Text,
  Group: View,
  Spinner: ActivityIndicator,
  Icon: StyledUIIcon,
});
const buttonStyle = tva({
  base: 'rounded-md flex-row items-center justify-center data-[focus-visible=true]:web:outline-none data-[focus-visible=true]:web:ring-2 data-[disabled=true]:opacity-40 gap-2 h-fit',
  variants: {
    variant: {
      default:
        'bg-primary data-[hover=true]:bg-primary/90 data-[active=true]:bg-primary/90',
      destructive:
        'bg-destructive data-[hover=true]:bg-destructive/90 data-[active=true]:bg-destructive/90 focus-visible:ring-destructive/20 dark:focus-visible:ring-destructive/40 dark:bg-destructive/60',
      outline:
        'border border-border bg-background shadow-xs data-[hover=true]:bg-accent data-[active=true]:bg-accent dark:bg-input/[0.045] dark:border-border/90 dark:data-[hover=true]:bg-input/[0.075] dark:data-[active=true]:bg-input/[0.075]',
      secondary:
        'bg-secondary text-secondary-foreground data-[hover=true]:bg-secondary/80 data-[active=true]:bg-secondary/80',
      ghost: 'data-[hover=true]:bg-accent data-[active=true]:bg-accent dark:data-[hover=true]:bg-accent/50 dark:data-[active=true]:bg-accent/50',
      link: 'text-primary underline-offset-4 data-[hover=true]:underline data-[active=true]:underline',
    },
    size: {
      default: 'px-4 py-2',
      sm: 'min-h-8 rounded-md px-3 text-xs',
      lg: 'min-h-10 rounded-md px-8',
      icon: 'min-h-9 min-w-9',
    },
  },
});
const buttonTextStyle = tva({
  base: 'web:select-none font-sans',
  parentVariants: {
    variant: {
      default: 'text-primary-foreground',
      destructive: 'text-white',
      outline: 'text-foreground data-[hover=true]:text-accent-foreground data-[active=true]:text-accent-foreground',
      secondary: 'text-secondary-foreground',
      ghost: 'text-foreground ',
      link: 'text-primary data-[hover=true]:underline data-[active=true]:underline',
    },
    size: {
      default: 'text-sm',
      sm: 'text-xs',
      lg: 'text-sm',
      icon: 'text-sm',
    },
  },
});

const buttonSpinnerStyle = tva({
  base: '',
  parentVariants: {
    size: {
      default: 'h-4 w-4',
      sm: 'h-3 w-3',
      lg: 'h-5 w-5',
      icon: 'h-4 w-4',
    },
  },
});

const buttonIconStyle = tva({
  base: 'fill-none pointer-events-none shrink-0',
  parentVariants: {
    variant: {
      default: 'text-primary-foreground',
      destructive: 'text-white',
      outline:
        'text-foreground data-[hover=true]:text-accent-foreground data-[active=true]:text-accent-foreground',
      secondary: 'text-secondary-foreground',
      ghost:
        'text-foreground data-[hover=true]:text-accent-foreground data-[active=true]:text-accent-foreground',
      link: 'text-primary',
    },
    size: {
      default: 'h-4 w-4',
      sm: 'h-3 w-3',
      lg: 'h-5 w-5',
      icon: 'h-4 w-4',
    },
  },
});
const buttonGroupStyle = tva({
  base: '',
  variants: {
    space: {
      'xs': 'gap-1',
      'sm': 'gap-2',
      'md': 'gap-3',
      'lg': 'gap-4',
      'xl': 'gap-5',
      '2xl': 'gap-6',
      '3xl': 'gap-7',
      '4xl': 'gap-8',
    },
    isAttached: {
      true: 'gap-0',
    },
    flexDirection: {
      'row': 'flex-row',
      'column': 'flex-col',
      'row-reverse': 'flex-row-reverse',
      'column-reverse': 'flex-col-reverse',
    },
  },
});
type IButtonProps = Omit<
  React.ComponentPropsWithoutRef<typeof UIButton>,
  'context'
> &
  VariantProps<typeof buttonStyle> & { className?: string };
const Button = React.forwardRef<
  React.ElementRef<typeof UIButton>,
  IButtonProps
>(({ className, variant = 'default', size = 'default', ...props }, ref) => {
  return (
    <UIButton
      ref={ref}
      {...props}
      className={buttonStyle({ variant, size, class: className })}
      context={{ variant, size }}
    />
  );
});
type IButtonTextProps = React.ComponentPropsWithoutRef<typeof UIButton.Text> &
  VariantProps<typeof buttonTextStyle> & { className?: string };
const ButtonText = React.forwardRef<
  React.ElementRef<typeof UIButton.Text>,
  IButtonTextProps
>(({ className, size, ...props }, ref) => {
  const { size: parentSize, variant: parentVariant } = useStyleContext(SCOPE);
  return (
    <UIButton.Text
      ref={ref}
      {...props}
      className={buttonTextStyle({
        parentVariants: {
          size: parentSize,
          variant: parentVariant,
        },
        size,
        class: className,
      })}
    />
  );
});
const ButtonSpinner = React.forwardRef<
  React.ElementRef<typeof UIButton.Spinner>,
  React.ComponentPropsWithoutRef<typeof UIButton.Spinner>
>(({ className, ...props }, ref) => {
  const { size: parentSize } = useStyleContext(SCOPE);
  return <UIButton.Spinner ref={ref} {...props} className={buttonSpinnerStyle({ parentVariants: { size: parentSize }, class: className })} />;
});
type IButtonIcon = React.ComponentPropsWithoutRef<typeof UIButton.Icon> &
  VariantProps<typeof buttonIconStyle> & {
    className?: string | undefined;
    as?: React.ElementType;
    height?: number;
    width?: number;
  };
const ButtonIcon = React.forwardRef<
  React.ElementRef<typeof UIButton.Icon>,
  IButtonIcon
>(({ className, size, ...props }, ref) => {
  const { size: parentSize, variant: parentVariant } = useStyleContext(SCOPE);
  if (typeof size === 'number') {
    return (
      <UIButton.Icon
        ref={ref}
        {...props}
        className={buttonIconStyle({ class: className })}
        size={size}
      />
    );
  } else if (
    (props.height !== undefined || props.width !== undefined) &&
    size === undefined
  ) {
    return (
      <UIButton.Icon
        ref={ref}
        {...props}
        className={buttonIconStyle({ class: className })}
      />
    );
  }
  return (
    <UIButton.Icon
      {...props}
      className={buttonIconStyle({
        parentVariants: {
          size: parentSize,
          variant: parentVariant,
        },
        size,
        class: className,
      })}
      ref={ref}
    />
  );
});
type IButtonGroupProps = React.ComponentPropsWithoutRef<typeof UIButton.Group> &
  VariantProps<typeof buttonGroupStyle>;
const ButtonGroup = React.forwardRef<
  React.ElementRef<typeof UIButton.Group>,
  IButtonGroupProps
>(
  (
    {
      className,
      space = 'md',
      isAttached = false,
      flexDirection = 'column',
      ...props
    },
    ref
  ) => {
    return (
      <UIButton.Group
        className={buttonGroupStyle({
          class: className,
          space,
          isAttached,
          flexDirection,
        })}
        {...props}
        ref={ref}
      />
    );
  }
);
Button.displayName = 'Button';
ButtonText.displayName = 'ButtonText';
ButtonSpinner.displayName = 'ButtonSpinner';
ButtonIcon.displayName = 'ButtonIcon';
ButtonGroup.displayName = 'ButtonGroup';
export { Button, ButtonGroup, ButtonIcon, ButtonSpinner, ButtonText };
```

### gluestack cardStyle

- File: `components/ui/card/styles.tsx` (16 lines)
- Description: tva base for gluestack Card.

```tsx
import { tva , isWeb } from '@gluestack-ui/utils/nativewind-utils';

const baseStyle = isWeb ? 'flex flex-col relative z-0' : '';

export const cardStyle = tva({
  base: `${baseStyle} flex-col bg-card border border-border rounded-xl shadow-sm`,
  variants: {
    size: {
      default: 'p-4 gap-6',
      sm: 'p-3 gap-3',
    },
  },
  defaultVariants: {
    size: 'default',
  },
});
```

### gluestack Card

- File: `components/ui/card/index.tsx` (23 lines)
- Description: Plain View with cardStyle; wrapped by src/components/ui/card.tsx (native; an index.web.tsx twin exists).
- Key props: size (default|sm), className

```tsx
'use client';
import React from 'react';
import { View } from 'react-native';
import { cardStyle } from './styles';
import type { VariantProps } from '@gluestack-ui/utils/nativewind-utils';

type ICardProps = React.ComponentPropsWithoutRef<typeof View> & 
  VariantProps<typeof cardStyle> & { 
    className?: string;
    size?: 'default' | 'sm';
  };

const Card = React.forwardRef<React.ComponentRef<typeof View>, ICardProps>(
  function Card({ className, size = 'default', ...props }, ref) {
    return (
      <View className={cardStyle({ size, class: className })} {...props} ref={ref} />
    );
  }
);

Card.displayName = 'Card';

export { Card };
```

### gluestack Input / InputField / InputSlot / InputIcon

- File: `components/ui/input/index.tsx` (115 lines)
- Description: tva-styled input container + field. Wrapped by src/components/ui/input.tsx.
- Key props: isInvalid, className

```tsx
'use client';
import React from 'react';
import { createInput } from '@gluestack-ui/core/input/creator';
import { View, Pressable, TextInput } from 'react-native';
import { tva , withStyleContext } from '@gluestack-ui/utils/nativewind-utils';

import { styled } from 'nativewind';
import type { VariantProps } from '@gluestack-ui/utils/nativewind-utils';
import { UIIcon } from '@gluestack-ui/core/icon/creator';

const SCOPE = 'INPUT';

const StyledUIIcon = styled(UIIcon, { className: "style" });

const UIInput = createInput({
  Root: withStyleContext(View, SCOPE),
  Icon: StyledUIIcon,
  Slot: Pressable,
  Input: TextInput,
});


const inputStyle = tva({
  base: 'min-h-9 w-full flex-row items-center rounded-md border border-border  dark:bg-input/30 bg-transparent shadow-xs transition-[color,box-shadow] overflow-hidden data-[focus=true]:outline-none data-[focus=true]:border-ring dark:data-[focus=true]:border-ring data-[focus=true]:web:ring-[3px] data-[focus=true]:web:ring-ring/50 data-[invalid=true]:border-destructive/40 dark:data-[invalid=true]:border-destructive/40 data-[invalid=true]:web:ring-destructive/20 dark:data-[invalid=true]:web:ring-destructive/40 data-[disabled=true]:pointer-events-none data-[disabled=true]:cursor-not-allowed data-[disabled=true]:opacity-50 px-3 gap-2',
});

const inputIconStyle = tva({
  base: 'justify-center items-center text-muted-foreground fill-none h-4 w-4',
});

const inputSlotStyle = tva({
  base: 'justify-center items-center web:disabled:cursor-not-allowed',
});

const inputFieldStyle = tva({
  base: 'flex-1 text-foreground text-sm md:text-sm py-1 h-full placeholder:text-muted-foreground  web:outline-none ios:leading-[0px] web:cursor-text web:data-[disabled=true]:cursor-not-allowed',
});

type IInputProps = React.ComponentProps<typeof UIInput> &
  VariantProps<typeof inputStyle> & { className?: string };
const Input = React.forwardRef<React.ComponentRef<typeof UIInput>, IInputProps>(
  function Input({ className, ...props }, ref) {
    return (
      <UIInput
        ref={ref}
        {...props}
        className={inputStyle({ class: className })}
        context={{}}
      />
    );
  }
);

type IInputIconProps = React.ComponentProps<typeof UIInput.Icon> &
  VariantProps<typeof inputIconStyle> & {
    className?: string;
    height?: number;
    width?: number;
  };

const InputIcon = React.forwardRef<
  React.ComponentRef<typeof UIInput.Icon>,
  IInputIconProps
>(function InputIcon({ className, ...props }, ref) {
  return (
    <UIInput.Icon
      ref={ref}
      {...props}
      className={inputIconStyle({ class: className })}
    />
  );
});

type IInputSlotProps = React.ComponentProps<typeof UIInput.Slot> &
  VariantProps<typeof inputSlotStyle> & { className?: string };

const InputSlot = React.forwardRef<
  React.ComponentRef<typeof UIInput.Slot>,
  IInputSlotProps
>(function InputSlot({ className, ...props }, ref) {
  return (
    <UIInput.Slot
      ref={ref}
      {...props}
      className={inputSlotStyle({
        class: className,
      })}
    />
  );
});

type IInputFieldProps = React.ComponentProps<typeof UIInput.Input> &
  VariantProps<typeof inputFieldStyle> & { className?: string };

const InputField = React.forwardRef<
  React.ComponentRef<typeof UIInput.Input>,
  IInputFieldProps
>(function InputField({ className, ...props }, ref) {
  return (
    <UIInput.Input
      ref={ref}
      {...props}
      className={inputFieldStyle({
        class: className,
      })}
    />
  );
});

Input.displayName = 'Input';
InputIcon.displayName = 'InputIcon';
InputSlot.displayName = 'InputSlot';
InputField.displayName = 'InputField';

export { Input, InputField, InputIcon, InputSlot };
```

### gluestack Spinner

- File: `components/ui/spinner/index.tsx` (47 lines)
- Description: ActivityIndicator wrapper. Wrapped by src/components/ui/spinner.tsx.
- Key props: size, color

```tsx
'use client';
import { ActivityIndicator } from 'react-native';
import React from 'react';
import { tva } from '@gluestack-ui/utils/nativewind-utils';
import { styled } from 'nativewind';


// nativewind 5.0.0-preview.3 types can't resolve this mapping; runtime supports it
 
const StyledActivityIndicator = styled(ActivityIndicator, {
  className: { target: 'style', nativeStyleToProp: { color: true } },
} as any) as unknown as React.ComponentType<
  React.ComponentProps<typeof ActivityIndicator> & {
    className?: string;
    ref?: React.Ref<React.ComponentRef<typeof ActivityIndicator>>;
  }
>;
const spinnerStyle = tva({});

const Spinner = React.forwardRef<
  React.ComponentRef<typeof ActivityIndicator>,
  React.ComponentProps<typeof ActivityIndicator>
>(function Spinner(
  {
    className,
    color,
    focusable = false,
    'aria-label': ariaLabel = 'loading',
    ...props
  },
  ref
) {
  return (
    <StyledActivityIndicator
      ref={ref}
      focusable={focusable}
      aria-label={ariaLabel}
      {...props}
      color={color}
      className={spinnerStyle({ class: className })}
    />
  );
});

Spinner.displayName = 'Spinner';

export { Spinner };
```

### gluestack AlertDialog family

- File: `components/ui/alert-dialog/index.tsx` (256 lines)
- Description: Modal dialog (Backdrop, Content, Header, Body, Footer, CloseButton) with reanimated entrance. Used by ConfirmDialog, routine detail log/info dialogs, AI plan confirm dialog.
- Key props: isOpen, onClose, size; Content className

```tsx
'use client';
import { createAlertDialog } from '@gluestack-ui/core/alert-dialog/creator';
import type { VariantProps } from '@gluestack-ui/utils/nativewind-utils';
import {
  tva,
  useStyleContext,
  withStyleContext,
} from '@gluestack-ui/utils/nativewind-utils';
import React from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeOut,
  ZoomIn
} from 'react-native-reanimated';

const SCOPE = 'ALERT_DIALOG';

const RootComponent = withStyleContext(View, SCOPE);

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
const AnimatedView = Animated.createAnimatedComponent(View);

const UIAccessibleAlertDialog = createAlertDialog({
  Root: RootComponent,
  Body: ScrollView,
  Content: AnimatedView,
  CloseButton: Pressable,
  Header: View,
  Footer: View,
  Backdrop: AnimatedPressable,
});

const alertDialogStyle = tva({
  base: 'group/modal w-full h-full justify-center items-center web:pointer-events-none',
  parentVariants: {
    size: {
      xs: '',
      sm: '',
      md: '',
      lg: '',
      full: '',
    },
  },
});

const alertDialogContentStyle = tva({
  base: 'bg-background rounded-lg overflow-hidden border border-border p-6',
  parentVariants: {
    size: {
      xs: 'w-[60%] max-w-[360px]',
      sm: 'w-[70%] max-w-[420px]',
      md: 'w-[80%] max-w-[510px]',
      lg: 'w-[90%] max-w-[640px]',
      full: 'w-full',
    },
  },
});

const alertDialogCloseButtonStyle = tva({
  base: 'group/alert-dialog-close-button z-10 rounded-sm p-2 data-[focus-visible=true]:bg-background/10 web:cursor-pointer outline-0',
});

const alertDialogHeaderStyle = tva({
  base: 'justify-between items-center flex-row',
});

const alertDialogFooterStyle = tva({
  base: 'flex-row justify-end items-center gap-3',
});

const alertDialogBodyStyle = tva({ base: '' });

const alertDialogBackdropStyle = tva({
  base: 'absolute left-0 top-0 right-0 bottom-0 bg-black/50 web:cursor-default',
});

type IAlertDialogProps = React.ComponentPropsWithoutRef<
  typeof UIAccessibleAlertDialog
> &
  VariantProps<typeof alertDialogStyle>;

type IAlertDialogContentProps = React.ComponentPropsWithoutRef<
  typeof UIAccessibleAlertDialog.Content
> &
  VariantProps<typeof alertDialogContentStyle> & { className?: string };

type IAlertDialogCloseButtonProps = React.ComponentPropsWithoutRef<
  typeof UIAccessibleAlertDialog.CloseButton
> &
  VariantProps<typeof alertDialogCloseButtonStyle>;

type IAlertDialogHeaderProps = React.ComponentPropsWithoutRef<
  typeof UIAccessibleAlertDialog.Header
> &
  VariantProps<typeof alertDialogHeaderStyle>;

type IAlertDialogFooterProps = React.ComponentPropsWithoutRef<
  typeof UIAccessibleAlertDialog.Footer
> &
  VariantProps<typeof alertDialogFooterStyle>;

type IAlertDialogBodyProps = React.ComponentPropsWithoutRef<
  typeof UIAccessibleAlertDialog.Body
> &
  VariantProps<typeof alertDialogBodyStyle>;

type IAlertDialogBackdropProps = React.ComponentPropsWithoutRef<
  typeof UIAccessibleAlertDialog.Backdrop
> &
  VariantProps<typeof alertDialogBackdropStyle> & { className?: string };

const AlertDialog = React.forwardRef<
  React.ComponentRef<typeof UIAccessibleAlertDialog>,
  IAlertDialogProps
>(function AlertDialog({ className, size = 'md', ...props }, ref) {
  return (
    <UIAccessibleAlertDialog
      ref={ref}
      {...props}
      className={alertDialogStyle({ class: className })}
      context={{ size }}
      pointerEvents="box-none"
    />
  );
});

const AlertDialogContent = React.forwardRef<
  React.ComponentRef<typeof UIAccessibleAlertDialog.Content>,
  IAlertDialogContentProps
>(function AlertDialogContent({ className, size, ...props }, ref) {
  const { size: parentSize } = useStyleContext(SCOPE);

  return (
    <UIAccessibleAlertDialog.Content
      pointerEvents="auto"
      entering={ZoomIn.duration(200).withInitialValues({
        transform: [{ scale: 0.9 }],
        // @ts-expect-error reanimated 4.5 types ZoomIn initial values as
        // transform-only; opacity is still applied at runtime
        opacity: 0,
      })}
      exiting={FadeOut.duration(200)}
      ref={ref}
      {...props}
      className={alertDialogContentStyle({
        parentVariants: {
          size: parentSize,
        },
        size,
        class: className,
      })}
    />
  );
});

const AlertDialogCloseButton = React.forwardRef<
  React.ComponentRef<typeof UIAccessibleAlertDialog.CloseButton>,
  IAlertDialogCloseButtonProps
>(function AlertDialogCloseButton({ className, ...props }, ref) {
  return (
    <UIAccessibleAlertDialog.CloseButton
      ref={ref}
      {...props}
      className={alertDialogCloseButtonStyle({
        class: className,
      })}
    />
  );
});

const AlertDialogHeader = React.forwardRef<
  React.ComponentRef<typeof UIAccessibleAlertDialog.Header>,
  IAlertDialogHeaderProps
>(function AlertDialogHeader({ className, ...props }, ref) {
  return (
    <UIAccessibleAlertDialog.Header
      ref={ref}
      {...props}
      className={alertDialogHeaderStyle({
        class: className,
      })}
    />
  );
});

const AlertDialogFooter = React.forwardRef<
  React.ComponentRef<typeof UIAccessibleAlertDialog.Footer>,
  IAlertDialogFooterProps
>(function AlertDialogFooter({ className, ...props }, ref) {
  return (
    <UIAccessibleAlertDialog.Footer
      ref={ref}
      {...props}
      className={alertDialogFooterStyle({
        class: className,
      })}
    />
  );
});

const AlertDialogBody = React.forwardRef<
  React.ComponentRef<typeof UIAccessibleAlertDialog.Body>,
  IAlertDialogBodyProps
>(function AlertDialogBody({ className, ...props }, ref) {
  return (
    <UIAccessibleAlertDialog.Body
      ref={ref}
      {...props}
      className={alertDialogBodyStyle({
        class: className,
      })}
    />
  );
});

const AlertDialogBackdrop = React.forwardRef<
  React.ComponentRef<typeof UIAccessibleAlertDialog.Backdrop>,
  IAlertDialogBackdropProps
>(function AlertDialogBackdrop({ className, style, ...props }, ref) {
  return (
    <UIAccessibleAlertDialog.Backdrop
      ref={ref}
      {...props}
      // Explicit rgba via style: the bg-black/50 class uses an opacity
      // modifier, which react-native-css doesn't compile — leaving the
      // backdrop invisible on native.
      style={[{ backgroundColor: 'rgba(0, 0, 0, 0.5)' }, style]}
      entering={FadeIn.duration(200).easing(Easing.linear)}
      exiting={FadeOut.duration(200).easing(Easing.linear)}
      className={alertDialogBackdropStyle({
        class: className,
      })}
    />
  );
});

AlertDialog.displayName = 'AlertDialog';
AlertDialogContent.displayName = 'AlertDialogContent';
AlertDialogCloseButton.displayName = 'AlertDialogCloseButton';
AlertDialogHeader.displayName = 'AlertDialogHeader';
AlertDialogFooter.displayName = 'AlertDialogFooter';
AlertDialogBody.displayName = 'AlertDialogBody';
AlertDialogBackdrop.displayName = 'AlertDialogBackdrop';

export {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogBody,
  AlertDialogCloseButton,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader
};

```

### gluestack Actionsheet family

- File: `components/ui/actionsheet/index.tsx` (469 lines)
- Description: Bottom sheet (Backdrop, Content, DragIndicator, Item, ItemText, ScrollView, ...) animated with @legendapp/motion. Used directly by the Home overflow menu.
- Key props: isOpen, onClose; Item onPress

```tsx
'use client';
import { H4 } from '@expo/html-elements';
import { createActionsheet } from '@gluestack-ui/core/actionsheet/creator';
import { UIIcon } from '@gluestack-ui/core/icon/creator';
import type { VariantProps } from '@gluestack-ui/utils/nativewind-utils';
import { tva } from '@gluestack-ui/utils/nativewind-utils';
import {
  AnimatePresence,
  createMotionAnimatedComponent,
  Motion,
  MotionComponentProps,
} from '@legendapp/motion';
import { styled } from 'nativewind';
import React from 'react';
import {
  FlatList,
  Pressable,
  PressableProps,
  ScrollView,
  SectionList,
  Text,
  View,
  ViewStyle,
  VirtualizedList,
} from 'react-native';

const ItemWrapper = React.forwardRef<
  React.ComponentRef<typeof Pressable>,
  PressableProps
>(function ItemWrapper({ ...props }, ref) {
  return <Pressable {...props} ref={ref} />;
});

type IMotionViewProps = React.ComponentProps<typeof View> &
  MotionComponentProps<typeof View, ViewStyle, unknown, unknown, unknown>;

const MotionView = Motion.View as React.ComponentType<IMotionViewProps>;

type IAnimatedPressableProps = React.ComponentProps<typeof Pressable> &
  MotionComponentProps<typeof Pressable, ViewStyle, unknown, unknown, unknown>;

const AnimatedPressable = createMotionAnimatedComponent(
  Pressable
) as React.ComponentType<IAnimatedPressableProps>;

const StyledUIIcon = styled(UIIcon, { className: "style" });

export const UIActionsheet = createActionsheet({
  Root: View,
  Content: MotionView,
  Item: ItemWrapper,
  ItemText: Text,
  DragIndicator: View,
  IndicatorWrapper: View,
  Backdrop: AnimatedPressable,
  ScrollView: ScrollView,
  VirtualizedList: VirtualizedList,
  FlatList: FlatList,
  SectionList: SectionList,
  SectionHeaderText: H4,
  Icon: StyledUIIcon,
  AnimatePresence: AnimatePresence,
});

const actionsheetStyle = tva({ base: 'w-full h-full web:pointer-events-none' });

const actionsheetContentStyle = tva({
  base: 'items-center rounded-t-lg p-4 bg-background web:pointer-events-auto web:select-none border-t border-border dark:border-border/10 max-h-[80vh] pb-safe',
});

const actionsheetItemStyle = tva({
  base: 'w-full flex-row items-center p-3 rounded-sm data-[disabled=true]:opacity-40 data-[disabled=true]:web:pointer-events-auto data-[disabled=true]:web:cursor-not-allowed data-[hover=true]:bg-accent data-[active=true]:bg-accent data-[focus=true]:bg-accent web:data-[focus-visible=true]:bg-accent gap-2',
});

const actionsheetItemTextStyle = tva({
  base: 'text-foreground font-normal text-sm',
  variants: {
    isTruncated: {
      true: '',
    },
    bold: {
      true: 'font-bold',
    },
    underline: {
      true: 'underline',
    },
    strikeThrough: {
      true: 'line-through',
    },
  },
});

const actionsheetDragIndicatorStyle = tva({
  base: 'w-[100px] h-2 bg-muted rounded-full',
});

const actionsheetDragIndicatorWrapperStyle = tva({
  base: 'w-full py-1 items-center',
});

const actionsheetBackdropStyle = tva({
  base: 'absolute left-0 top-0 right-0 bottom-0 bg-[#000]/50 web:cursor-default web:pointer-events-auto',
});

const actionsheetScrollViewStyle = tva({
  base: 'w-full h-auto',
});

const actionsheetVirtualizedListStyle = tva({
  base: 'w-full h-auto',
});

const actionsheetFlatListStyle = tva({
  base: 'w-full h-auto',
});

const actionsheetSectionListStyle = tva({
  base: 'w-full h-auto',
});

const actionsheetSectionHeaderTextStyle = tva({
  base: 'leading-5 font-semibold my-0 text-muted-foreground p-3 uppercase text-xs',
  variants: {
    isTruncated: {
      true: '',
    },
    bold: {
      true: 'font-bold',
    },
    underline: {
      true: 'underline',
    },
    strikeThrough: {
      true: 'line-through',
    },
    sub: {
      true: 'text-xs',
    },
    italic: {
      true: 'italic',
    },
    highlight: {
      true: 'bg-yellow-500',
    },
  },
});

const actionsheetIconStyle = tva({
  base: 'text-foreground fill-none h-4 w-4',
});

type IActionsheetProps = VariantProps<typeof actionsheetStyle> &
  React.ComponentPropsWithoutRef<typeof UIActionsheet>;

type IActionsheetContentProps = VariantProps<typeof actionsheetContentStyle> &
  React.ComponentPropsWithoutRef<typeof UIActionsheet.Content> & {
    className?: string;
  };

type IActionsheetItemProps = VariantProps<typeof actionsheetItemStyle> &
  React.ComponentPropsWithoutRef<typeof UIActionsheet.Item>;

type IActionsheetItemTextProps = VariantProps<typeof actionsheetItemTextStyle> &
  React.ComponentPropsWithoutRef<typeof UIActionsheet.ItemText>;

type IActionsheetDragIndicatorProps = VariantProps<
  typeof actionsheetDragIndicatorStyle
> &
  React.ComponentPropsWithoutRef<typeof UIActionsheet.DragIndicator>;

type IActionsheetDragIndicatorWrapperProps = VariantProps<
  typeof actionsheetDragIndicatorWrapperStyle
> &
  React.ComponentPropsWithoutRef<typeof UIActionsheet.DragIndicatorWrapper>;

type IActionsheetBackdropProps = VariantProps<typeof actionsheetBackdropStyle> &
  React.ComponentPropsWithoutRef<typeof UIActionsheet.Backdrop> & {
    className?: string;
  };

type IActionsheetScrollViewProps = VariantProps<
  typeof actionsheetScrollViewStyle
> &
  React.ComponentPropsWithoutRef<typeof UIActionsheet.ScrollView>;

type IActionsheetVirtualizedListProps = VariantProps<
  typeof actionsheetVirtualizedListStyle
> &
  React.ComponentPropsWithoutRef<typeof UIActionsheet.VirtualizedList>;

type IActionsheetFlatListProps = VariantProps<typeof actionsheetFlatListStyle> &
  React.ComponentPropsWithoutRef<typeof UIActionsheet.FlatList>;

type IActionsheetSectionListProps = VariantProps<
  typeof actionsheetSectionListStyle
> &
  React.ComponentPropsWithoutRef<typeof UIActionsheet.SectionList>;

type IActionsheetSectionHeaderTextProps = VariantProps<
  typeof actionsheetSectionHeaderTextStyle
> &
  React.ComponentPropsWithoutRef<typeof UIActionsheet.SectionHeaderText>;

type IActionsheetIconProps = VariantProps<typeof actionsheetIconStyle> &
  React.ComponentPropsWithoutRef<typeof UIActionsheet.Icon> & {
    className?: string;
    as?: React.ElementType;
    height?: number;
    width?: number;
  };

const Actionsheet = React.forwardRef<
  React.ComponentRef<typeof UIActionsheet>,
  IActionsheetProps
>(function Actionsheet({ className, ...props }, ref) {
  return (
    <UIActionsheet
      className={actionsheetStyle({
        class: className,
      })}
      ref={ref}
      {...props}
    />
  );
});

const ActionsheetContent = React.forwardRef<
  React.ComponentRef<typeof UIActionsheet.Content>,
  IActionsheetContentProps
>(function ActionsheetContent({ className, ...props }, ref) {
  return (
    <UIActionsheet.Content
      className={actionsheetContentStyle({
        class: className,
      })}
      ref={ref}
      {...props}
    />
  );
});

const ActionsheetItem = React.forwardRef<
  React.ComponentRef<typeof UIActionsheet.Item>,
  IActionsheetItemProps
>(function ActionsheetItem({ className, ...props }, ref) {
  return (
    <UIActionsheet.Item
      className={actionsheetItemStyle({
        class: className,
      })}
      ref={ref}
      {...props}
    />
  );
});

const ActionsheetItemText = React.forwardRef<
  React.ComponentRef<typeof UIActionsheet.ItemText>,
  IActionsheetItemTextProps
>(function ActionsheetItemText(
  { isTruncated, bold, underline, strikeThrough, className, ...props },
  ref
) {
  return (
    <UIActionsheet.ItemText
      className={actionsheetItemTextStyle({
        class: className,
        isTruncated: Boolean(isTruncated),
        bold: Boolean(bold),
        underline: Boolean(underline),
        strikeThrough: Boolean(strikeThrough),
      })}
      ref={ref}
      {...props}
    />
  );
});

const ActionsheetDragIndicator = React.forwardRef<
  React.ComponentRef<typeof UIActionsheet.DragIndicator>,
  IActionsheetDragIndicatorProps
>(function ActionsheetDragIndicator({ className, ...props }, ref) {
  return (
    <UIActionsheet.DragIndicator
      className={actionsheetDragIndicatorStyle({
        class: className,
      })}
      ref={ref}
      {...props}
    />
  );
});

const ActionsheetDragIndicatorWrapper = React.forwardRef<
  React.ComponentRef<typeof UIActionsheet.DragIndicatorWrapper>,
  IActionsheetDragIndicatorWrapperProps
>(function ActionsheetDragIndicatorWrapper({ className, ...props }, ref) {
  return (
    <UIActionsheet.DragIndicatorWrapper
      className={actionsheetDragIndicatorWrapperStyle({
        class: className,
      })}
      ref={ref}
      {...props}
    />
  );
});

const ActionsheetBackdrop = React.forwardRef<
  React.ComponentRef<typeof UIActionsheet.Backdrop>,
  IActionsheetBackdropProps
>(function ActionsheetBackdrop({ className, style, ...props }, ref) {
  return (
    <UIActionsheet.Backdrop
      initial={{
        opacity: 0,
      }}
      animate={{
        opacity: 1,
      }}
      exit={{
        opacity: 0,
      }}
      transition={{
        type: 'timing',
        duration: 200,
      }}
      {...props}
      // Explicit rgba via style: the bg-[#000]/50 class uses an opacity
      // modifier, which react-native-css doesn't compile — leaving the
      // backdrop invisible on native. Also covers SelectBackdrop (delegates
      // here). Pressable style may be a press-state function — compose it.
      style={
        typeof style === 'function'
          ? (state) => [{ backgroundColor: 'rgba(0, 0, 0, 0.5)' }, style(state)]
          : [{ backgroundColor: 'rgba(0, 0, 0, 0.5)' }, style]
      }
      className={actionsheetBackdropStyle({
        class: className,
      })}
      ref={ref}
    />
  );
});

const ActionsheetScrollView = React.forwardRef<
  React.ComponentRef<typeof UIActionsheet.ScrollView>,
  IActionsheetScrollViewProps
>(function ActionsheetScrollView({ className, ...props }, ref) {
  return (
    <UIActionsheet.ScrollView
      className={actionsheetScrollViewStyle({
        class: className,
      })}
      ref={ref}
      {...props}
    />
  );
});

const ActionsheetVirtualizedList = React.forwardRef<
  React.ComponentRef<typeof UIActionsheet.VirtualizedList>,
  IActionsheetVirtualizedListProps
>(function ActionsheetVirtualizedList({ className, ...props }, ref) {
  return (
    <UIActionsheet.VirtualizedList
      className={actionsheetVirtualizedListStyle({
        class: className,
      })}
      ref={ref}
      {...props}
    />
  );
});

const ActionsheetFlatList = React.forwardRef<
  React.ComponentRef<typeof UIActionsheet.FlatList>,
  IActionsheetFlatListProps
>(function ActionsheetFlatList({ className, ...props }, ref) {
  return (
    <UIActionsheet.FlatList
      className={actionsheetFlatListStyle({
        class: className,
      })}
      ref={ref}
      {...props}
    />
  );
});

const ActionsheetSectionList = React.forwardRef<
  React.ComponentRef<typeof UIActionsheet.SectionList>,
  IActionsheetSectionListProps
>(function ActionsheetSectionList({ className, ...props }, ref) {
  return (
    <UIActionsheet.SectionList
      className={actionsheetSectionListStyle({
        class: className,
      })}
      ref={ref}
      {...props}
    />
  );
});

const ActionsheetSectionHeaderText = React.forwardRef<
  React.ComponentRef<typeof UIActionsheet.SectionHeaderText>,
  IActionsheetSectionHeaderTextProps
>(function ActionsheetSectionHeaderText(
  {
    className,
    isTruncated,
    bold,
    underline,
    strikeThrough,
    sub,
    italic,
    highlight,
    ...props
  },
  ref
) {
  return (
    <UIActionsheet.SectionHeaderText
      className={actionsheetSectionHeaderTextStyle({
        class: className,
        isTruncated: Boolean(isTruncated),
        bold: Boolean(bold),
        underline: Boolean(underline),
        strikeThrough: Boolean(strikeThrough),
        sub: Boolean(sub),
        italic: Boolean(italic),
        highlight: Boolean(highlight),
      })}
      ref={ref}
      {...props}
    />
  );
});

const ActionsheetIcon = React.forwardRef<
  React.ComponentRef<typeof UIActionsheet.Icon>,
  IActionsheetIconProps
>(function ActionsheetIcon({ className, height, width, ...props }, ref) {
  if (typeof height === 'number' || typeof width === 'number') {
    return (
      <UIActionsheet.Icon
        ref={ref}
        {...props}
        height={height}
        width={width}
        className={actionsheetIconStyle({ class: className })}
      />
    );
  }
  return (
    <UIActionsheet.Icon
      className={actionsheetIconStyle({ class: className })}
      ref={ref}
      {...props}
    />
  );
});

export {
  Actionsheet, ActionsheetBackdrop, ActionsheetContent, ActionsheetDragIndicator,
  ActionsheetDragIndicatorWrapper, ActionsheetFlatList, ActionsheetIcon, ActionsheetItem,
  ActionsheetItemText, ActionsheetScrollView, ActionsheetSectionHeaderText, ActionsheetSectionList, ActionsheetVirtualizedList
};
```

### gluestack Select family

- File: `components/ui/select/index.tsx` (264 lines)
- Description: Select trigger/input/icon + portal that reuses the select-actionsheet. Wrapped by SelectField.
- Key props: selectedValue, initialLabel, onValueChange

```tsx
'use client';

import React from 'react';
import { tva ,
  withStyleContext,
  useStyleContext,
} from '@gluestack-ui/utils/nativewind-utils';
import { UIIcon } from '@gluestack-ui/core/icon/creator';

import type { VariantProps } from '@gluestack-ui/utils/nativewind-utils';
import { createSelect } from '@gluestack-ui/core/select/creator';
import { styled } from 'nativewind';
import {
  Actionsheet,
  ActionsheetContent,
  ActionsheetItem,
  ActionsheetItemText,
  ActionsheetDragIndicator,
  ActionsheetDragIndicatorWrapper,
  ActionsheetBackdrop,
  ActionsheetScrollView,
  ActionsheetVirtualizedList,
  ActionsheetFlatList,
  ActionsheetSectionList,
  ActionsheetSectionHeaderText,
} from './select-actionsheet';
import { Pressable, View, TextInput } from 'react-native';

const SelectTriggerWrapper = React.forwardRef<
  React.ComponentRef<typeof Pressable>,
  React.ComponentProps<typeof Pressable>
>(function SelectTriggerWrapper({ ...props }, ref) {
  return <Pressable {...props} ref={ref} />;
});

const selectIconStyle = tva({
  base: 'text-foreground/50 fill-none',
  parentVariants: {
    size: {
      '2xs': 'h-3 w-3',
      'xs': 'h-3.5 w-3.5',
      'sm': 'h-4 w-4',
      'md': 'h-[18px] w-[18px]',
      'lg': 'h-5 w-5',
      'xl': 'h-6 w-6',
    },
  },
});

const selectStyle = tva({
  base: '',
});

const selectTriggerStyle = tva({
  base: 'border border-border rounded flex-row items-center overflow-hidden data-[hover=true]:border-primary/80 data-[focus=true]:border-primary/80 data-[disabled=true]:opacity-40 data-[disabled=true]:data-[hover=true]:border-border/80',
  variants: {
    size: {
      xl: 'min-h-12',
      lg: 'min-h-11',
      md: 'min-h-10',
      sm: 'min-h-9',
    },
    variant: {
      underlined:
        'border-0 border-b rounded-none data-[hover=true]:border-primary/80 data-[focus=true]:border-primary/80 data-[focus=true]:web:shadow-[inset_0_-1px_0_0] data-[focus=true]:web:shadow-primary/80 data-[invalid=true]:border-destructive data-[invalid=true]:web:shadow-destructive',
      outline:
        'data-[focus=true]:border-primary/80 data-[focus=true]:web:shadow-[inset_0_0_0_1px] data-[focus=true]:data-[hover=true]:web:shadow-primary/80 data-[invalid=true]:web:shadow-[inset_0_0_0_1px] data-[invalid=true]:border-destructive data-[invalid=true]:web:shadow-destructive data-[invalid=true]:data-[hover=true]:border-destructive',
      rounded:
        'rounded-full data-[focus=true]:border-primary/80 data-[focus=true]:web:shadow-[inset_0_0_0_1px] data-[focus=true]:web:shadow-primary/80 data-[invalid=true]:border-destructive data-[invalid=true]:web:shadow-destructive',
    },
  },
});

const selectInputStyle = tva({
  base: 'px-3 placeholder:text-foreground/50 web:w-full h-full text-foreground/90 pointer-events-none web:outline-none ios:leading-[0px] py-0',
  parentVariants: {
    size: {
      xl: 'text-xl',
      lg: 'text-lg',
      md: 'text-base',
      sm: 'text-sm',
    },
    variant: {
      underlined: 'px-0',
      outline: '',
      rounded: 'px-4',
    },
  },
});

const StyledIcon = styled(UIIcon, {
  className: {
    target: 'style',
  },
});

const UISelect = createSelect(
  {
    Root: View,
    Trigger: withStyleContext(SelectTriggerWrapper),
    Input: TextInput,
    Icon: StyledIcon,
  },
  {
    Portal: Actionsheet,
    Backdrop: ActionsheetBackdrop,
    Content: ActionsheetContent,
    DragIndicator: ActionsheetDragIndicator,
    DragIndicatorWrapper: ActionsheetDragIndicatorWrapper,
    Item: ActionsheetItem,
    ItemText: ActionsheetItemText,
    ScrollView: ActionsheetScrollView,
    VirtualizedList: ActionsheetVirtualizedList,
    FlatList: ActionsheetFlatList,
    SectionList: ActionsheetSectionList,
    SectionHeaderText: ActionsheetSectionHeaderText,
  }
);

type ISelectProps = VariantProps<typeof selectStyle> &
  React.ComponentProps<typeof UISelect> & { className?: string };

const Select = React.forwardRef<
  React.ComponentRef<typeof UISelect>,
  ISelectProps
>(function Select({ className, ...props }, ref) {
  return (
    <UISelect
      className={selectStyle({
        class: className,
      })}
      ref={ref}
      {...props}
    />
  );
});

type ISelectTriggerProps = VariantProps<typeof selectTriggerStyle> &
  React.ComponentProps<typeof UISelect.Trigger> & { className?: string };

const SelectTrigger = React.forwardRef<
  React.ComponentRef<typeof UISelect.Trigger>,
  ISelectTriggerProps
>(function SelectTrigger(
  { className, size = 'md', variant = 'outline', ...props },
  ref
) {
  return (
    <UISelect.Trigger
      className={selectTriggerStyle({
        class: className,
        size,
        variant,
      })}
      ref={ref}
      context={{ size, variant }}
      {...props}
    />
  );
});

type ISelectInputProps = VariantProps<typeof selectInputStyle> &
  React.ComponentProps<typeof UISelect.Input> & { className?: string };

const SelectInput = React.forwardRef<
  React.ComponentRef<typeof UISelect.Input>,
  ISelectInputProps
>(function SelectInput({ className, ...props }, ref) {
  const { size: parentSize, variant: parentVariant } = useStyleContext();
  return (
    <UISelect.Input
      className={selectInputStyle({
        class: className,
        parentVariants: {
          size: parentSize,
          variant: parentVariant,
        },
      })}
      ref={ref}
      {...props}
    />
  );
});

type ISelectIcon = VariantProps<typeof selectIconStyle> &
  React.ComponentProps<typeof UISelect.Icon> & { className?: string };

const SelectIcon = React.forwardRef<
  React.ComponentRef<typeof UISelect.Icon>,
  ISelectIcon
>(function SelectIcon({ className, size, ...props }, ref) {
  const { size: parentSize } = useStyleContext();
  if (typeof size === 'number') {
    return (
      <UISelect.Icon
        ref={ref}
        {...props}
        className={selectIconStyle({ class: className })}
        size={size}
      />
    );
  } else if (
    //@ts-expect-error : web only
    (props?.height !== undefined || props?.width !== undefined) &&
    size === undefined
  ) {
    return (
      <UISelect.Icon
        ref={ref}
        {...props}
        className={selectIconStyle({ class: className })}
      />
    );
  }
  return (
    <UISelect.Icon
      className={selectIconStyle({
        class: className,
        size,
        parentVariants: {
          size: parentSize,
        },
      })}
      ref={ref}
      {...props}
    />
  );
});

Select.displayName = 'Select';
SelectTrigger.displayName = 'SelectTrigger';
SelectInput.displayName = 'SelectInput';
SelectIcon.displayName = 'SelectIcon';

// Actionsheet Components
const SelectPortal = UISelect.Portal;
const SelectBackdrop = UISelect.Backdrop;
const SelectContent = UISelect.Content;
const SelectDragIndicator = UISelect.DragIndicator;
const SelectDragIndicatorWrapper = UISelect.DragIndicatorWrapper;
const SelectItem = UISelect.Item;
const SelectScrollView = UISelect.ScrollView;
const SelectVirtualizedList = UISelect.VirtualizedList;
const SelectFlatList = UISelect.FlatList;
const SelectSectionList = UISelect.SectionList;
const SelectSectionHeaderText = UISelect.SectionHeaderText;

export {
  Select,
  SelectTrigger,
  SelectInput,
  SelectIcon,
  SelectPortal,
  SelectBackdrop,
  SelectContent,
  SelectDragIndicator,
  SelectDragIndicatorWrapper,
  SelectItem,
  SelectScrollView,
  SelectVirtualizedList,
  SelectFlatList,
  SelectSectionList,
  SelectSectionHeaderText,
};
```

### gluestack select-actionsheet (style section only)

- File: `components/ui/select/select-actionsheet.tsx` (556 lines)
- Description: Internal bottom sheet used by gluestack Select. Its component wiring duplicates `components/ui/actionsheet/index.tsx` above; only the tva style block (lines 94-221), which differs (rounded-t-3xl content, smaller drag indicator, item text sizes), is reproduced here.

```tsx
const actionsheetStyle = tva({ base: 'w-full h-full web:pointer-events-none' });

const actionsheetContentStyle = tva({
  base: 'items-center rounded-tl-3xl rounded-tr-3xl p-2 bg-background web:pointer-events-auto web:select-none shadow-lg pb-safe',
});

const actionsheetItemStyle = tva({
  base: 'w-full flex-row items-center p-3 rounded-sm data-[disabled=true]:opacity-40 data-[disabled=true]:web:pointer-events-auto data-[disabled=true]:web:cursor-not-allowed hover:bg-accent/40 active:bg-accent/50 data-[focus=true]:bg-accent/20 web:data-[focus-visible=true]:bg-accent/40 data-[checked=true]:bg-accent/80',
});

const actionsheetItemTextStyle = tva({
  base: 'text-foreground/70 font-normal font-body tracking-md text-left mx-2',
  variants: {
    isTruncated: {
      true: '',
    },
    bold: {
      true: 'font-bold',
    },
    underline: {
      true: 'underline',
    },
    strikeThrough: {
      true: 'line-through',
    },
    size: {
      '2xs': 'text-2xs',
      'xs': 'text-xs',
      'sm': 'text-sm',
      'md': 'text-base',
      'lg': 'text-lg',
      'xl': 'text-xl',
      '2xl': 'text-2xl',
      '3xl': 'text-3xl',
      '4xl': 'text-4xl',
      '5xl': 'text-5xl',
      '6xl': 'text-6xl',
    },
  },
  defaultVariants: {
    size: 'md',
  },
});

const actionsheetDragIndicatorStyle = tva({
  base: 'w-16 h-1 bg-muted-foreground rounded-full',
});

const actionsheetDragIndicatorWrapperStyle = tva({
  base: 'w-full py-1 items-center',
});

const actionsheetBackdropStyle = tva({
  base: 'absolute left-0 top-0 right-0 bottom-0 bg-[#000]/50 web:cursor-default web:pointer-events-auto',
});

const actionsheetScrollViewStyle = tva({
  base: 'w-full h-auto',
});

const actionsheetVirtualizedListStyle = tva({
  base: 'w-full h-auto',
});

const actionsheetFlatListStyle = tva({
  base: 'w-full h-auto',
});

const actionsheetSectionListStyle = tva({
  base: 'w-full h-auto',
});

const actionsheetSectionHeaderTextStyle = tva({
  base: 'leading-5 font-bold font-heading my-0 text-foreground/50 p-3 uppercase',
  variants: {
    isTruncated: {
      true: '',
    },
    bold: {
      true: 'font-bold',
    },
    underline: {
      true: 'underline',
    },
    strikeThrough: {
      true: 'line-through',
    },
    size: {
      '5xl': 'text-5xl',
      '4xl': 'text-4xl',
      '3xl': 'text-3xl',
      '2xl': 'text-2xl',
      'xl': 'text-xl',
      'lg': 'text-lg',
      'md': 'text-base',
      'sm': 'text-sm',
      'xs': 'text-xs',
    },

    sub: {
      true: 'text-xs',
    },
    italic: {
      true: 'italic',
    },
    highlight: {
      true: 'bg-yellow500',
    },
  },
  defaultVariants: {
    size: 'xs',
  },
});

const actionsheetIconStyle = tva({
  base: 'text-foreground/90',
  variants: {
    size: {
      '2xs': 'h-3 w-3',
      'xs': 'h-3.5 w-3.5',
      'sm': 'h-4 w-4',
      'md': 'w-4 h-4',
      'lg': 'h-5 w-5',
      'xl': 'h-6 w-6',
    },
  },
});

```

