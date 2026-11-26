# ZYRON — Layouts & App Chrome

Phone-first Expo Router app. Layout nesting for every signed-in screen:

```
app/_layout.tsx                RootLayout: fonts + theme gate, providers, OfflineBanner strip, root Stack (fade), AuthGate redirects
└─ app/(tabs)/_layout.tsx      TabsLayout: expo-router <Tabs> with custom FloatingTabBar dock + floating RestTimerBar
   ├─ index.tsx                Home (no native header; draws HeaderPanel itself)
   ├─ routines/_layout.tsx     Stack: index + [id] headerless, create = modal with native header
   ├─ meals/_layout.tsx        Stack: index headerless, create/edit = modals with native header
   ├─ progress/_layout.tsx     Stack: index headerless, history with native header
   ├─ profile.tsx              (no header)
   └─ settings.tsx             hidden tab (href: null), native header + custom back chevron
app/(auth)/_layout.tsx         Stack, headerless (login, register)
app/(onboarding)/_layout.tsx   Stack, headerless, gestures off
app/index.tsx                  Splash-matching loader while AuthGate redirects
```

Key chrome facts:
- **No persistent top app bar.** Each tab root draws its own title with `HeaderPanel` (safe-area top padding + 20px gutter, flat canvas) and a `DisplayText size={27}` title. Pushed/modal screens use the native stack header: canvas background, no shadow, Schibsted Grotesk 700 18px title, `content-primary` tint.
- **Bottom navigation = `FloatingTabBar`**: an absolutely positioned floating dock (left/right 16, bottom 14 + safe inset, height 66, radius 26, surface bg, 1px border, soft drop shadow). 5 items Home / Entrena (Train) / Nutrición (Fuel) / Progreso / Tú (You) with lucide icons home, dumbbell, utensils, chart-column, user. Active = ink icon+label plus a 5px cyan dot above the icon; inactive = muted. Screens add `pb-28` or `DOCK_CLEARANCE` (96) + inset to clear it.
- **Screen gutter**: 20px horizontal (`px-5`), vertical rhythm `py-6 gap-5` in `Screen` by default.
- **Web**: whole app renders as a centered 480px column (`WEB_MAX_WIDTH`) with side borders over a `webGutter` page color.
- **Global overlays**: `OfflineBanner` (status strip under the status bar: amber offline / info while syncing), `ToastProvider` toasts at the top, `RestTimerBar` floating rest countdown just above the dock.
- **Brand mark** (`BrandMark`, `ZyronMark`, `ZyronWordmark`) is only used on Login/Register (and the splash loader uses the PNG splash icon). The tab screens currently show no logo.

---

## Root layout

### RootLayout + AuthGate

- File: `app/_layout.tsx` (223 lines)
- Description: Loads fonts (Hanken Grotesk 400-900, Schibsted Grotesk 600-800, Orbitron 500), restores theme before first paint, wraps react-query persist, i18n, GluestackUIProvider, Auth, Toast, RestTimer providers; renders OfflineBanner above a headerless fading Stack; web renders a centered 480px column. AuthGate redirects between (auth) / (onboarding) / (tabs).

```tsx
import "@/src/global.css";
import { GluestackUIProvider } from "@/components/ui/gluestack-ui-provider";
import { OfflineBanner } from "@/src/components/offline-banner";
import { ToastProvider } from "@/src/components/ui";
import { useAuth } from "@/src/hooks/use-auth";
import i18n from "@/src/i18n";
import { setupOnlineManager } from "@/src/lib/online";
import { flushOutbox } from "@/src/lib/outbox";
import { persister, PERSIST_MAX_AGE, queryClient } from "@/src/lib/query-client";
import { setupRestAlerts } from "@/src/lib/rest-alert";
import { AuthProvider } from "@/src/providers/auth-provider";
import { RestTimerProvider } from "@/src/providers/rest-timer-provider";
import { useColors } from "@/src/theme/colors";
import { WEB_MAX_WIDTH } from "@/src/theme/layout";
import { applyThemeMode, getStoredThemeMode } from "@/src/theme/theme-mode";
import { useThemeMode } from "@/src/theme/theme-store";
import { supabase } from "@/src/utils/supabase";
import {
  HankenGrotesk_400Regular,
  HankenGrotesk_500Medium,
  HankenGrotesk_600SemiBold,
  HankenGrotesk_700Bold,
  HankenGrotesk_800ExtraBold,
  HankenGrotesk_900Black,
} from "@expo-google-fonts/hanken-grotesk";
import { Orbitron_500Medium } from "@expo-google-fonts/orbitron";
import {
  SchibstedGrotesk_600SemiBold,
  SchibstedGrotesk_700Bold,
  SchibstedGrotesk_800ExtraBold,
} from "@expo-google-fonts/schibsted-grotesk";
import { focusManager } from "@tanstack/react-query";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { AppState, Platform, View } from "react-native";
import Constants from "expo-constants";
import { useFonts } from "expo-font";
import { Stack, useRouter, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect } from "react";
import { I18nextProvider } from "react-i18next";

SplashScreen.preventAutoHideAsync();

// react-query has no "window focus" in RN — drive it from AppState so
// returning to the app refetches stale queries. Foregrounding also restarts
// the auth token refresh timer and retries any queued offline writes.
setupOnlineManager();
// Audio session, Android channel and notification handler for the rest timer.
// Idempotent, and cheap enough to do before anything asks for a countdown.
setupRestAlerts();
AppState.addEventListener("change", (status) => {
  focusManager.setFocused(status === "active");
  if (status === "active") {
    supabase.auth.startAutoRefresh();
    void flushOutbox();
  } else {
    supabase.auth.stopAutoRefresh();
  }
});

function AuthGate() {
  const { session, loading, onboardingCompleted } = useAuth();
  const segments = useSegments();
  const router = useRouter();


  useEffect(() => {
    if (loading) return;
    // Wait until onboarding status is fetched for logged-in users
    if (session && onboardingCompleted === null) return;

    const inAuthGroup = (segments[0]) === "(auth)";
    const inOnboarding = (segments[0]) === "(onboarding)";
    const inTabs = (segments[0]) === "(tabs)";


    if (!session && !inAuthGroup) {
      router.replace("/(auth)/login");
    } else if (session && !onboardingCompleted && !inOnboarding) {
      router.replace("/(onboarding)");
    } else if (session && onboardingCompleted && !inTabs) {
      router.replace("/(tabs)");
    }
  }, [session, loading, onboardingCompleted, segments, router]);

  return null;
}

export default function RootLayout() {
  const colors = useColors();
  const [fontsLoaded] = useFonts({
    // Body/labels/buttons — the `.font-*` weight utilities in global.css
    HankenGrotesk_400Regular,
    HankenGrotesk_500Medium,
    HankenGrotesk_600SemiBold,
    HankenGrotesk_700Bold,
    HankenGrotesk_800ExtraBold,
    HankenGrotesk_900Black,
    // Display — screen/card titles and ALL numerals (`.font-display*`)
    SchibstedGrotesk_600SemiBold,
    SchibstedGrotesk_700Bold,
    SchibstedGrotesk_800ExtraBold,
    // Brand voice — taglines only (`.font-brand`)
    Orbitron_500Medium,
  });

  // Restore the saved theme before first paint (joins the splash gate with
  // font loading) so a dark-mode user never sees a light flash on cold start.
  // Store-backed (not local state) so later toggles re-render the provider —
  // on web its mode prop controls the OS media listener.
  const themeMode = useThemeMode();
  useEffect(() => {
    getStoredThemeMode()
      .then(applyThemeMode)
      // A theme failure must never gate `ready` — fall back and render.
      .catch(() => applyThemeMode("system"));
  }, []);

  const ready = fontsLoaded && themeMode !== null;

  // Production web only. The worker is network-first with a cache fallback,
  // which in dev can hand back a stale Metro bundle after a reload — you'd be
  // testing yesterday's JS with nothing to show for it. Registering it also
  // fails noisily in embedded browsers that disallow service workers, which
  // buries real errors in the console during testing.
  useEffect(() => {
    if (__DEV__) return;
    if (Platform.OS === "web" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);

  const onLayoutRootView = useCallback(async () => {
    if (ready) {
      await SplashScreen.hideAsync();
    }
  }, [ready]);

  useEffect(() => {
    onLayoutRootView();
  }, [onLayoutRootView]);

  if (!ready) return null;

  return (
    <PersistQueryClientProvider
      client={queryClient}
      persistOptions={{
        persister,
        maxAge: PERSIST_MAX_AGE,
        // Cache-bust when the app version changes
        buster: Constants.expoConfig?.version ?? "0",
        dehydrateOptions: {
          shouldDehydrateQuery: (query) => query.state.status === "success",
          // Writes are persisted by the outbox, not react-query
          shouldDehydrateMutation: () => false,
        },
      }}
      onSuccess={() => {
        // Cache restored — safe to drain writes queued before the restart
        void flushOutbox();
      }}
    >
      <I18nextProvider i18n={i18n}>
        <GluestackUIProvider mode={themeMode ?? "system"}>
          <AuthProvider>
          <ToastProvider>
          {/* Above the router: one rest countdown app-wide, so it survives
              navigating between screens and tabs mid-set. */}
          <RestTimerProvider>
            {/* "auto" tracks the active scheme: light icons on dark, dark on light */}
            <StatusBar style="auto" />
            <View
              style={{
                flex: 1,
                backgroundColor:
                  Platform.OS === "web" ? colors.webGutter : colors.brandDark,
              }}
            >
            <View
              style={[
                { flex: 1 },
                // Phone-first screens: on web render the whole app (tab bar
                // included) as a centered column instead of full-bleed.
                Platform.OS === "web" && {
                  width: "100%" as const,
                  maxWidth: WEB_MAX_WIDTH,
                  marginHorizontal: "auto" as const,
                  borderLeftWidth: 1,
                  borderRightWidth: 1,
                  borderColor: colors.border,
                },
              ]}
            >
              <OfflineBanner />
              {/* Group switches are router.replace calls — fade reads right */}
              <Stack
                screenOptions={{
                  headerShown: false,
                  animation: "fade",
                  animationDuration: 250,
                  // Native screen container — themed so transitions never
                  // flash white in dark mode
                  contentStyle: { backgroundColor: colors.brandDark },
                }}
              >
                <Stack.Screen name="index" />
                <Stack.Screen name="(auth)" />
                <Stack.Screen name="(onboarding)" />
                <Stack.Screen name="(tabs)" />
              </Stack>
            </View>
            </View>
            <AuthGate />
          </RestTimerProvider>
            </ToastProvider>
          </AuthProvider>
        </GluestackUIProvider>
      </I18nextProvider>
    </PersistQueryClientProvider>
  );
}
```

### Index (splash loader)

- File: `app/index.tsx` (24 lines)
- Description: Black canvas with the 200px splash icon PNG and a large spinner, shown while AuthGate redirects.

```tsx
import { Image } from "expo-image";
import React from "react";

import { Spinner } from "@/src/components/ui";
import { useColors } from "@/src/theme/colors";
import { View } from "@/src/tw";

// This route shows a loader while AuthGate in _layout.tsx handles the redirect.
// Styled to match the native splash (black canvas, same logo) so the handoff
// from splash to this screen reads as one continuous loading state.
export default function Index() {
  const colors = useColors();
  return (
    <View className="flex-1 items-center justify-center gap-6 bg-black">
      <Image
        source={require("@/assets/images/app-icon/splash-icon.png")}
        style={{ width: 200, height: 200 }}
        contentFit="contain"
        accessibilityIgnoresInvertColors
      />
      <Spinner size="large" color={colors.brandSecondary} />
    </View>
  );
}
```

### WEB_MAX_WIDTH

- File: `src/theme/layout.ts` (7 lines)
- Description: Web column width constant (480).

```ts
/**
 * Web-only layout constants. The app is designed phone-first, so on web the
 * whole tree renders inside a centered column of this width (see
 * app/_layout.tsx). Anything that sizes itself from the window width must
 * clamp to this so it doesn't overflow the column.
 */
export const WEB_MAX_WIDTH = 480;
```

### GluestackUIProvider

- File: `components/ui/gluestack-ui-provider/index.tsx` (49 lines)
- Description: Sets nativewind color scheme from the theme mode and applies gluestack semantic vars; hosts Overlay + Toast providers (native).
- Key props: mode (light|dark|system)

```tsx
import React, { useEffect } from 'react';
import { config } from './config';
import { View, ViewProps } from 'react-native';
import { OverlayProvider } from '@gluestack-ui/core/overlay/creator';
import { ToastProvider } from '@gluestack-ui/core/toast/creator';
import { useColorScheme } from 'nativewind';
import {
  useGluestackColors as useGluestackColorsHook,
  useCalendarTheme as useCalendarThemeHook,
} from './useGluestackColors';

export type ModeType = 'light' | 'dark' | 'system';

// Re-export color hooks
export const useGluestackColors = useGluestackColorsHook;
export const useCalendarTheme = useCalendarThemeHook;
export type { GluestackColors } from './useGluestackColors';

export function GluestackUIProvider({
  mode = 'system',
  ...props
}: {
  mode?: ModeType;
  children?: React.ReactNode;
  style?: ViewProps['style'];
}) {
  const { colorScheme, setColorScheme } = useColorScheme();

  useEffect(() => {
    // nativewind setColorScheme is Appearance.setColorScheme; valid values
    // are 'light' | 'dark' | 'unspecified' — 'unspecified' follows the OS.
    setColorScheme(mode === 'system' ? 'unspecified' : mode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  return (
    <View
      style={[
        config[colorScheme === 'dark' ? 'dark' : 'light'],
        { flex: 1, height: '100%', width: '100%' },
        props.style,
      ]}
    >
      <OverlayProvider>
        <ToastProvider>{props.children}</ToastProvider>
      </OverlayProvider>
    </View>
  );
}
```

---

## Tabs layout + bottom navigation

### TabsLayout

- File: `app/(tabs)/_layout.tsx` (67 lines)
- Description: expo-router Tabs using FloatingTabBar as tabBar; all tab headers hidden except Settings (hidden tab with back chevron); mounts RestTimerBar above the dock.

```tsx
import { router, Tabs } from "expo-router";
import React from "react";
import { useTranslation } from "react-i18next";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { FloatingTabBar } from "@/src/components/floating-tab-bar";
import { RestTimerBar } from "@/src/components/rest-timer-bar";
import { Icon } from "@/src/components/ui/icon";
import { useColors } from "@/src/theme/colors";
import { Pressable, View } from "@/src/tw";

export default function TabsLayout() {
  const colors = useColors();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  // Clear the dock's own top edge: it sits at bottom 14 + inset and is 66 tall.
  const restBarBottom = 80 + insets.bottom;
  return (
    <View className="flex-1">
    <Tabs
      // The dock floats over the scene, so screens add pb-28 to their scroll
      // content instead of the navigator reserving a bar-height inset.
      tabBar={(props) => <FloatingTabBar {...props} />}
      screenOptions={{
        animation: "shift",
        // Native scene container — themed so tab switches never flash
        // white in dark mode
        sceneStyle: { backgroundColor: colors.brandDark },
        headerStyle: { backgroundColor: colors.brandDark },
        headerTintColor: colors.contentPrimary,
        headerShadowVisible: false,
        headerTitleStyle: { fontFamily: "SchibstedGrotesk_700Bold", fontSize: 18 },
      }}
    >
      <Tabs.Screen name="index" options={{ title: t("tabs.home"), headerShown: false }} />
      <Tabs.Screen name="routines" options={{ title: t("tabs.routines"), headerShown: false }} />
      <Tabs.Screen name="meals" options={{ title: t("tabs.meals"), headerShown: false }} />
      <Tabs.Screen name="progress" options={{ title: t("tabs.progress"), headerShown: false }} />
      <Tabs.Screen name="profile" options={{ title: t("tabs.profile"), headerShown: false }} />
      {/* Reached from the home menu, not the dock (href: null hides it).
          Tabs headers have no native back button — provide one. */}
      <Tabs.Screen
        name="settings"
        options={{
          href: null,
          title: t("settings.title"),
          headerLeft: () => (
            <Pressable
              onPress={() => router.back()}
              accessibilityRole="button"
              accessibilityLabel={t("common.back")}
              className="pl-3 pr-2 py-1"
              hitSlop={8}
            >
              <Icon name="chevron-left" size={24} color={colors.contentPrimary} />
            </Pressable>
          ),
        }}
      />
    </Tabs>

    {/* Floats over every tab screen, above the dock. Renders nothing when no
        rest is running. */}
    <RestTimerBar bottom={restBarBottom} />
    </View>
  );
}
```

### FloatingTabBar (+ DOCK_CLEARANCE)

- File: `src/components/floating-tab-bar.tsx` (119 lines)
- Description: Floating rounded dock with 5 tabs; active tab = ink icon/label + 5px cyan dot. Exports DOCK_CLEARANCE=96 used by sticky footers and the FAB.
- Key props: state.index (active tab), routes; labels/icons hardcoded

```tsx
import React from "react";
import { useTranslation } from "react-i18next";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Icon, type IconName } from "@/src/components/ui/icon";
import { useColors } from "@/src/theme/colors";
import { Pressable, Text, View } from "@/src/tw";

/**
 * Habbito floating dock. Active item = ink icon/label plus a 5px cyan dot
 * above the glyph — the dot, not color alone, signals the active tab.
 * Order/labels: Home · Train · Fuel · Progress · You.
 *
 * The dock is `position: absolute` and floats over EVERY screen inside the
 * Tabs navigator — including screens pushed onto a tab's own nested Stack
 * (e.g. a routine's detail view), not just the 5 tab roots. Anything with
 * its own sticky bottom bar (a Screen `footer`, a FAB) must add
 * DOCK_CLEARANCE + insets.bottom of space itself or the dock silently
 * overlaps and hides it — scrollable content instead uses a flat pb-28
 * since it can scroll clear on its own.
 */
export const DOCK_CLEARANCE = 96;

const ICONS: Record<string, IconName> = {
  index: "home",
  routines: "dumbbell",
  meals: "utensils",
  progress: "chart",
  profile: "user",
};

const LABEL_KEYS: Record<string, string> = {
  index: "tabs.home",
  routines: "tabs.train",
  meals: "tabs.fuel",
  progress: "tabs.progress",
  profile: "tabs.you",
};

// Structurally typed: @react-navigation/bottom-tabs is a transitive dep of
// expo-router, so importing BottomTabBarProps from it isn't resolvable here.
type TabRoute = { key: string; name: string };
type TabBarProps = {
  state: { index: number; routes: TabRoute[] };
  navigation: {
    emit: (event: {
      type: "tabPress";
      target: string;
      canPreventDefault: true;
    }) => { defaultPrevented: boolean };
    navigate: (name: string) => void;
  };
};

export function FloatingTabBar({ state, navigation }: TabBarProps) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();

  return (
    <View
      className="absolute flex-row items-center bg-surface border border-border"
      style={{
        left: 16,
        right: 16,
        bottom: 14 + insets.bottom,
        height: 66,
        paddingHorizontal: 6,
        borderRadius: 26,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 14 },
        shadowOpacity: 0.16,
        shadowRadius: 26,
        elevation: 14,
      }}
    >
      {state.routes
        .filter((route) => ICONS[route.name] != null)
        .map((route) => {
          const focused = state.index === state.routes.indexOf(route);
          const color = focused ? colors.contentPrimary : colors.contentMuted;
          const label = t(LABEL_KEYS[route.name]);
          return (
            <Pressable
              key={route.key}
              accessibilityRole="button"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={label}
              onPress={() => {
                const event = navigation.emit({
                  type: "tabPress",
                  target: route.key,
                  canPreventDefault: true,
                });
                if (!focused && !event.defaultPrevented) {
                  navigation.navigate(route.name);
                }
              }}
              className="flex-1 items-center gap-0.5 py-1.5"
            >
              <View
                className="rounded-full"
                style={{
                  width: 5,
                  height: 5,
                  marginBottom: 1,
                  backgroundColor: focused ? colors.brandPrimary : "transparent",
                }}
              />
              <Icon name={ICONS[route.name]} size={23} color={color} />
              <Text className="font-bold" style={{ fontSize: 9.5, letterSpacing: 0.2, color }}>
                {label}
              </Text>
            </Pressable>
          );
        })}
    </View>
  );
}
```

### RestTimerBar

- File: `src/components/rest-timer-bar.tsx` (214 lines)
- Description: Floating rest-countdown card above the dock (thin progress strip, big Schibsted mm:ss, exercise label, pause/resume and skip circle buttons). Renders nothing when no rest is running.
- Key props: bottom (px offset)

```tsx
import React, { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { FadeInDown, FadeOutUp } from "react-native-reanimated";

import { DisplayText, ProgressBar } from "@/src/components/ui";
import { Icon } from "@/src/components/ui/icon";
import { formatClock, useRestTimer } from "@/src/providers/rest-timer-provider";
import { useColors } from "@/src/theme/colors";
import { Pressable, Text, View } from "@/src/tw";
import { AnimatedView } from "@/src/tw/animated";

/**
 * The "+30" control is hidden for now. Flip to true to bring it back — the
 * button, its confirmation flash, and the double-tap cooldown are all still
 * here and wired up, so this is the only line that needs changing.
 */
const SHOW_ADD_TIME = false;

/** Seconds the "+30" control adds. */
const ADD_SECONDS = 30;
/** How long the confirmation stays up before it floats away. */
const FLASH_MS = 900;
/**
 * Ignore repeat presses for this long. Tuned to sit above an accidental
 * double-tap (~250ms) but below a deliberate second press, so someone who
 * genuinely wants +60 just taps again and it lands.
 */
const COOLDOWN_MS = 600;

/**
 * The floating rest countdown. Rendered once, above the dock, so it survives
 * scrolling the routine, opening a dialog, or switching tabs mid-rest.
 *
 * Renders nothing when idle — it must never occupy space it isn't using.
 */
export function RestTimerBar({ bottom = 0 }: { bottom?: number }) {
  const { t } = useTranslation();
  const colors = useColors();
  const { remaining, total, label, running, paused, stop, togglePause, addTime } =
    useRestTimer();

  // Adding time moves the clock by a number that's easy to miss mid-set, so the
  // press gets its own confirmation. Keyed by a counter rather than a boolean:
  // remounting is what replays the entering animation, so tapping twice quickly
  // reads as two distinct bumps instead of one stuck label.
  const [flashId, setFlashId] = useState(0);
  const nextId = useRef(0);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Cooldown is held in a ref AND mirrored to state: the ref is the actual
  // guard (it's current the instant the handler runs, so a double-tap inside
  // one render tick can't slip through), while the state exists only to dim
  // the button so the ignored press doesn't read as a broken tap.
  const coolingRef = useRef(false);
  const [cooling, setCooling] = useState(false);
  const cooldownRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timeoutRef.current != null) clearTimeout(timeoutRef.current);
      if (cooldownRef.current != null) clearTimeout(cooldownRef.current);
    };
  }, []);

  const bumpTime = () => {
    if (coolingRef.current) return;
    coolingRef.current = true;
    setCooling(true);
    if (cooldownRef.current != null) clearTimeout(cooldownRef.current);
    cooldownRef.current = setTimeout(() => {
      coolingRef.current = false;
      setCooling(false);
    }, COOLDOWN_MS);

    addTime(ADD_SECONDS);
    nextId.current += 1;
    const id = nextId.current;
    setFlashId(id);
    if (timeoutRef.current != null) clearTimeout(timeoutRef.current);
    // Guarded by id so a stale timer can't clear a newer flash.
    timeoutRef.current = setTimeout(
      () => setFlashId((cur) => (cur === id ? 0 : cur)),
      FLASH_MS,
    );
  };

  if (!running) return null;

  const frac = total > 0 ? Math.max(0, Math.min(1, remaining / total)) : 0;
  const done = remaining === 0;

  return (
    <View
      pointerEvents="box-none"
      style={{ position: "absolute", left: 0, right: 0, bottom, zIndex: 50 }}
    >
      {/* Floats above the clock it just changed, so the eye connects "+30s"
          with the number that jumped. Outside the card, or it would be clipped. */}
      {flashId !== 0 && (
        <AnimatedView
          key={flashId}
          entering={FadeInDown.duration(140)}
          exiting={FadeOutUp.duration(280)}
          pointerEvents="none"
          style={{ position: "absolute", left: 34, bottom: 92, zIndex: 60 }}
        >
          <DisplayText size={17} tabular style={{ color: colors.success }}>
            {`+${ADD_SECONDS}s`}
          </DisplayText>
        </AnimatedView>
      )}

      <View className="mx-5 mb-2 overflow-hidden rounded-3xl border border-border bg-surface">
        {/* Progress drains left-to-right as the rest burns down. */}
        <ProgressBar
          value={frac}
          height={4}
          color={done ? colors.success : colors.brandPrimary}
        />

        <View className="flex-row items-center gap-3 px-4 py-3">
          <View className="min-w-0 flex-1">
            <DisplayText
              size={24}
              weight="extrabold"
              tabular
              className={done ? "text-success" : undefined}
            >
              {formatClock(remaining)}
            </DisplayText>
            <Text className="text-xs text-content-tertiary" numberOfLines={1}>
              {done ? t("restTimer.done") : (label ?? t("restTimer.eyebrow"))}
            </Text>
          </View>

          {!done && (
            <>
              {SHOW_ADD_TIME && (
                <CircleBtn
                  label={t("restTimer.add30")}
                  onPress={bumpTime}
                  disabled={cooling}
                  tint={colors.contentSecondary}
                >
                  <Text className="text-[11px] font-semibold text-content-secondary">
                    {`+${ADD_SECONDS}`}
                  </Text>
                </CircleBtn>
              )}

              <CircleBtn
                label={t(paused ? "restTimer.resume" : "restTimer.pause")}
                onPress={togglePause}
                tint={colors.contentSecondary}
              >
                <Icon
                  name={paused ? "play" : "pause"}
                  size={16}
                  color={colors.contentSecondary}
                />
              </CircleBtn>
            </>
          )}

          <CircleBtn
            label={t("restTimer.skip")}
            onPress={stop}
            tint={colors.brandPrimaryDark}
            solid
          >
            <Icon name="x" size={17} color={colors.brandPrimaryDark} />
          </CircleBtn>
        </View>
      </View>
    </View>
  );
}

function CircleBtn({
  children,
  label,
  onPress,
  tint,
  solid = false,
  disabled = false,
}: {
  children: React.ReactNode;
  label: string;
  onPress: () => void;
  tint: string;
  solid?: boolean;
  disabled?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      hitSlop={6}
      className="h-9 w-9 flex-none items-center justify-center rounded-full border"
      style={{
        borderColor: tint,
        backgroundColor: solid ? `${tint}22` : "transparent",
        // Dimmed rather than hidden: the control must stay where the thumb
        // expects it, and the fade explains why the next tap did nothing.
        opacity: disabled ? 0.4 : 1,
      }}
    >
      {children}
    </Pressable>
  );
}
```

---

## Nested stack layouts

### RoutinesLayout

- File: `app/(tabs)/routines/_layout.tsx` (50 lines)
- Description: Stack: index and [id] headerless (own title / image hero); create presented as modal with native header.

```tsx
import { Stack } from "expo-router";
import { Platform } from "react-native";
import { useTranslation } from "react-i18next";

import { useColors } from "@/src/theme/colors";

// Deep-linking straight to "[id]"/"create" (e.g. from the Home tab) otherwise
// builds this stack with no "index" beneath it — no parent screen means no
// back button. This forces index to always be inserted first.
export const unstable_settings = {
  initialRouteName: "index",
};

export default function RoutinesLayout() {
  const colors = useColors();
  const { t } = useTranslation();
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.brandDark },
        headerTintColor: colors.contentPrimary,
        headerShadowVisible: false,
        headerTitleStyle: { fontFamily: "SchibstedGrotesk_700Bold", fontSize: 18 },
        contentStyle: { backgroundColor: colors.brandDark },
        // iOS keeps the native push (parallax + swipe-back); Android's OEM
        // default varies, so pin it
        ...(Platform.OS === "android" && { animation: "slide_from_right" as const }),
      }}
    >
      {/* index and [id] draw their own titles (screen title / image hero), so
          the native header is off for both. */}
      <Stack.Screen
        name="index"
        options={{ title: t("routines.myRoutines"), headerShown: false }}
      />
      <Stack.Screen
        name="[id]"
        options={{ title: t("routines.routineTitle"), headerShown: false }}
      />
      <Stack.Screen
        name="create"
        options={{
          title: t("routines.newRoutine"),
          presentation: "modal",
          ...(Platform.OS === "android" && { animation: "slide_from_bottom" as const }),
        }}
      />
    </Stack>
  );
}
```

### MealsLayout

- File: `app/(tabs)/meals/_layout.tsx` (51 lines)
- Description: Stack: index headerless; create (Add food) and edit presented as modals with native header.

```tsx
import { Stack } from "expo-router";
import { Platform } from "react-native";
import { useTranslation } from "react-i18next";

import { useColors } from "@/src/theme/colors";

// Deep-linking straight to "create"/"edit" (e.g. from the Home tab) otherwise
// builds this stack with no "index" beneath it — no parent screen means no
// back button. This forces index to always be inserted first.
export const unstable_settings = {
  initialRouteName: "index",
};

export default function MealsLayout() {
  const colors = useColors();
  const { t } = useTranslation();
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.brandDark },
        headerTintColor: colors.contentPrimary,
        headerShadowVisible: false,
        headerTitleStyle: { fontFamily: "SchibstedGrotesk_700Bold", fontSize: 18 },
        contentStyle: { backgroundColor: colors.brandDark },
        // iOS keeps the native push (parallax + swipe-back); Android's OEM
        // default varies, so pin it
        ...(Platform.OS === "android" && { animation: "slide_from_right" as const }),
      }}
    >
      {/* The tab screens draw their own screen titles (spec: 26–29px in
          content), so the native header is off for the index routes. */}
      <Stack.Screen name="index" options={{ title: t("meals.diary"), headerShown: false }} />
      <Stack.Screen
        name="create"
        options={{
          title: t("meals.addFood"),
          presentation: "modal",
          ...(Platform.OS === "android" && { animation: "slide_from_bottom" as const }),
        }}
      />
      <Stack.Screen
        name="edit"
        options={{
          title: t("meals.editFood"),
          presentation: "modal",
          ...(Platform.OS === "android" && { animation: "slide_from_bottom" as const }),
        }}
      />
    </Stack>
  );
}
```

### ProgressLayout

- File: `app/(tabs)/progress/_layout.tsx` (29 lines)
- Description: Stack: index headerless; history with native header ('Historial').

```tsx
import { Stack } from "expo-router";
import { Platform } from "react-native";
import { useTranslation } from "react-i18next";

import { useColors } from "@/src/theme/colors";

export default function ProgressLayout() {
  const colors = useColors();
  const { t } = useTranslation();
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.brandDark },
        headerTintColor: colors.contentPrimary,
        headerShadowVisible: false,
        headerTitleStyle: { fontFamily: "SchibstedGrotesk_700Bold", fontSize: 18 },
        contentStyle: { backgroundColor: colors.brandDark },
        ...(Platform.OS === "android" && { animation: "slide_from_right" as const }),
      }}
    >
      {/* index draws its own screen title (spec: 26–29px in content) */}
      <Stack.Screen
        name="index"
        options={{ title: t("tabs.progress"), headerShown: false }}
      />
      <Stack.Screen name="history" options={{ title: t("progress.historial") }} />
    </Stack>
  );
}
```

### AuthLayout

- File: `app/(auth)/_layout.tsx` (17 lines)
- Description: Headerless stack on the canvas color.

```tsx
import { Stack } from "expo-router";
import { Platform } from "react-native";

import { useColors } from "@/src/theme/colors";

export default function AuthLayout() {
  const colors = useColors();
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.brandDark },
        ...(Platform.OS === "android" && { animation: "slide_from_right" as const }),
      }}
    />
  );
}
```

### OnboardingLayout

- File: `app/(onboarding)/_layout.tsx` (16 lines)
- Description: Headerless stack, swipe-back disabled.

```tsx
import { Stack } from "expo-router";

import { useColors } from "@/src/theme/colors";

export default function OnboardingLayout() {
  const colors = useColors();
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        gestureEnabled: false,
        contentStyle: { backgroundColor: colors.brandDark },
      }}
    />
  );
}
```

---

## Page wrappers & headers

### Screen

- File: `src/components/ui/screen.tsx` (91 lines)
- Description: Standard page wrapper: canvas bg, ScrollView with 20px gutter (px-5 py-6 gap-5), optional pull-to-refresh (cyan), keyboard avoiding, and a pinned footer slot (sticky CTA bars).
- Key props: scroll, keyboard, refreshing, onRefresh, className, contentContainerClassName, scrollRef, footer

```tsx
import { useHeaderHeight } from "expo-router/react-navigation";
import React from "react";
import {
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  ScrollView as RNScrollView,
} from "react-native";

import { useColors } from "@/src/theme/colors";
import { ScrollView, View } from "@/src/tw";
import { cn } from "@/src/utils/cn";

type ScreenProps = {
  children: React.ReactNode;
  /** Wrap content in a ScrollView (default true). */
  scroll?: boolean;
  /** Wrap in KeyboardAvoidingView — use on screens with text inputs. */
  keyboard?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  className?: string;
  contentContainerClassName?: string;
  /** Access the underlying ScrollView (e.g. to scrollTo a section). */
  scrollRef?: React.Ref<RNScrollView>;
  /** Pinned below the scroll content, above the tab bar (e.g. a sticky save bar). */
  footer?: React.ReactNode;
};

export function Screen({
  children,
  scroll = true,
  keyboard = false,
  refreshing = false,
  onRefresh,
  className,
  contentContainerClassName,
  scrollRef,
  footer,
}: ScreenProps) {
  const colors = useColors();
  const headerHeight = useHeaderHeight();

  const content = scroll ? (
    <ScrollView
      ref={scrollRef}
      className="flex-1"
      // 20px screen gutter (spec); tab screens add pb-28 so content clears
      // the floating dock.
      contentContainerClassName={cn("px-5 py-6 gap-5", contentContainerClassName)}
      keyboardShouldPersistTaps="handled"
      refreshControl={
        onRefresh != null ? (
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.brandPrimary}
            colors={[colors.brandPrimary]}
            progressBackgroundColor={colors.surface}
          />
        ) : undefined
      }
    >
      {children}
    </ScrollView>
  ) : (
    <View className={cn("flex-1", contentContainerClassName)}>{children}</View>
  );

  return (
    <View className={cn("flex-1 bg-brand-dark", className)}>
      {keyboard ? (
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          // "padding" on Android too: with edge-to-edge enabled (SDK 54 default),
          // adjustResize no longer resizes the window, so KAV must do the work.
          behavior="padding"
          // Header offset is an iOS concept (translucent headers overlap
          // content); on Android it just over-pads, leaving a blank strip
          // above the keyboard.
          keyboardVerticalOffset={Platform.OS === "ios" ? headerHeight : 0}
        >
          {content}
        </KeyboardAvoidingView>
      ) : (
        content
      )}
      {footer}
    </View>
  );
}
```

### HeaderPanel

- File: `src/components/ui/header-panel.tsx` (28 lines)
- Description: Tab-root page header: flat canvas, safe-area top + 14, 20px gutter, 12 bottom; children are the DisplayText title (+ subtitle / actions).
- Key props: className, children

```tsx
import React from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { View } from "@/src/tw";
import { cn } from "@/src/utils/cn";

type HeaderPanelProps = {
  className?: string;
  children: React.ReactNode;
};

/**
 * Page header: flat canvas, safe-area-aware padding, screen gutter of 20.
 * Deliberately undecorated — the hierarchy comes from type and from the
 * feature card underneath it, not from a panel treatment.
 */
export function HeaderPanel({ className, children }: HeaderPanelProps) {
  const insets = useSafeAreaInsets();

  return (
    <View
      className={cn("bg-brand-dark", className)}
      style={{ paddingTop: insets.top + 14, paddingHorizontal: 20, paddingBottom: 12 }}
    >
      {children}
    </View>
  );
}
```

### SectionHeader

- File: `src/components/ui/section-header.tsx` (26 lines)
- Description: In-page section title row (Schibsted 19) with optional 'See all' link (Home).
- Key props: title, actionLabel, onAction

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

### OfflineBanner

- File: `src/components/offline-banner.tsx` (103 lines)
- Description: Global animated strip under the status bar: amber 'offline · N pending' or info 'syncing'; hidden when online with no queue.

```tsx
import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Platform } from "react-native";
import {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useToast } from "@/src/components/ui";
import { DUR, EASE_IN, EASE_OUT } from "@/src/lib/motion";
import { useIsOnline } from "@/src/lib/online";
import { subscribeFlushResult, usePendingCount } from "@/src/lib/outbox";
import { useColors } from "@/src/theme/colors";
import { Text, View } from "@/src/tw";
import { AnimatedView } from "@/src/tw/animated";
import { Icon } from "@/src/components/ui/icon";

// Global connectivity strip under the status bar: amber while offline (with
// the queued-change count), brand-colored while a reconnect flush is draining,
// hidden otherwise. Also surfaces flush outcomes as toasts.
//
// Always mounted: the strip animates its real (measured) height so the
// content below reflows smoothly instead of jumping.
export function OfflineBanner() {
  const colors = useColors();
  const { t } = useTranslation();
  const online = useIsOnline();
  const pending = usePendingCount();
  const insets = useSafeAreaInsets();
  const toast = useToast();

  const visible = !(online && pending === 0);
  const [contentHeight, setContentHeight] = useState(0);
  const progress = useSharedValue(0);

  // Successful syncs are silent — the banner disappearing is signal enough.
  // Only surface drops, where queued changes were lost.
  useEffect(
    () =>
      subscribeFlushResult((result) => {
        if (result === "dropped") {
          toast.show({ type: "error", message: t("common.syncFailedToast") });
        }
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t],
  );

  useEffect(() => {
    progress.value = withTiming(visible ? 1 : 0, {
      duration: DUR.base,
      easing: visible ? EASE_OUT : EASE_IN,
    });
  }, [visible, progress]);

  const containerStyle = useAnimatedStyle(() => ({
    // Unclamped on the first frame so onLayout can measure the content
    height: contentHeight === 0 ? undefined : progress.value * contentHeight,
    opacity: progress.value,
  }));

  // On web, overlay the banner instead of keeping it in flow: its animated
  // height would otherwise reflow every screen below it each time online/pending
  // toggles (a refetch or reachability blip), shifting all content ~28px and
  // making components "jump" after interaction. Native keeps the in-flow push,
  // where the reflow is intended and smooth.
  const webOverlay =
    Platform.OS === "web"
      ? ({ position: "absolute", top: 0, left: 0, right: 0, zIndex: 50 } as const)
      : null;

  return (
    <AnimatedView
      className={online ? "bg-info-soft" : "bg-warning-soft"}
      style={[{ overflow: "hidden" }, webOverlay, containerStyle]}
      pointerEvents={visible ? "auto" : "none"}
    >
      <View
        onLayout={(e) => setContentHeight(e.nativeEvent.layout.height)}
        style={{ paddingTop: insets.top }}
      >
        <View className="flex-row items-center justify-center gap-2 px-4 py-1.5">
          <Icon
            name={online ? "refresh" : "wifi-off"}
            size={14}
            color={online ? colors.brandPrimaryDark : colors.warning}
          />
          <Text
            className={`text-xs font-medium ${online ? "text-brand-primary-dark" : "text-warning"}`}
          >
            {online
              ? t("common.syncing")
              : pending > 0
                ? `${t("common.offlineBanner")} · ${t("common.pendingChanges", { count: pending })}`
                : t("common.offlineBanner")}
          </Text>
        </View>
      </View>
    </AnimatedView>
  );
}
```

---

## Brand mark

### BrandMark / ZyronMark / ZyronWordmark

- File: `src/components/brand-mark.tsx` (104 lines)
- Description: ZYRON logo as inline SVG paths: chevron 'A' mark (fixed ZYRON blue #1A56F0), outlined ZYRON wordmark (follows content-primary), stacked lockup with optional 'TRAIN • EVOLVE • CONQUER' tagline. Used on Login (size 150) and Register (size 132).
- Key props: BrandMark: size (mark width, default 190), tagline, className. ZyronMark: size, color. ZyronWordmark: size (cap height), color

```tsx
import React from "react";
import Svg, { Path } from "react-native-svg";

import { useColors } from "@/src/theme/colors";
import { Text, View } from "@/src/tw";
import { cn } from "@/src/utils/cn";

/**
 * ZYRON brand marks. The geometry here is the same path data the asset
 * generator emits — edit scripts/brand/generate-brand-assets.py and rerun it
 * rather than nudging numbers in one place only.
 */

/** ZYRON blue. Fixed in both schemes: the logo does not follow the theme. */
export const ZYRON_BLUE = "#1A56F0";
export const ZYRON_BLUE_DEEP = "#0B3FD4";

// Two nested chevrons reading as an "A", drawn in a tight 120 x 92 box.
const MARK_VIEWBOX = "0 0 120 92";
const MARK_RATIO = 92 / 120;
const MARK_OUTER = "M60 0L120 92L60 36L0 92Z";
const MARK_INNER = "M60 50L98 92L60 71L22 92Z";

// ZYRON as outlines on a 100-unit cap height, 774 wide with the tracking
// baked into each glyph's x offset.
const WORD_VIEWBOX = "0 0 774 100";
const WORD_RATIO = 774 / 100;
const GLYPHS: { d: string; x: number }[] = [
  { x: 0, d: "M0 0H108V14L21 86H108V100H0V86L87 14H0Z" },
  { x: 166, d: "M0 0L48 58V100H62V58L110 0H92L55 45L18 0Z" },
  {
    x: 334,
    d:
      "M0 0H84A20 20 0 0 1 104 20V32A20 20 0 0 1 84 52H60L104 100H82L38 52H14V100H0Z" +
      "M14 14H84A6 6 0 0 1 90 20V32A6 6 0 0 1 84 38H14Z",
  },
  {
    x: 496,
    d:
      "M34 0H78A34 30 0 0 1 112 30V70A34 30 0 0 1 78 100H34A34 30 0 0 1 0 70V30A34 30 0 0 1 34 0Z" +
      "M36 14H76A22 20 0 0 1 98 34V66A22 20 0 0 1 76 86H36A22 20 0 0 1 14 66V34A22 20 0 0 1 36 14Z",
  },
  { x: 666, d: "M0 0H14L94 81V0H108V100H94L14 19V100H0Z" },
];

/** The chevron mark on its own. `size` is the width; height follows. */
export function ZyronMark({ size = 120, color = ZYRON_BLUE }: { size?: number; color?: string }) {
  const height = Math.round(size * MARK_RATIO);
  return (
    <Svg width={size} height={height} viewBox={MARK_VIEWBOX}>
      <Path d={MARK_OUTER} fill={color} />
      <Path d={MARK_INNER} fill={color} />
    </Svg>
  );
}

/** The ZYRON wordmark. `size` is the cap height; width follows. */
export function ZyronWordmark({ size = 36, color }: { size?: number; color?: string }) {
  const colors = useColors();
  const fill = color ?? colors.contentPrimary;
  return (
    <Svg width={Math.round(size * WORD_RATIO)} height={size} viewBox={WORD_VIEWBOX}>
      {GLYPHS.map((g) => (
        <Path key={g.x} d={g.d} fill={fill} fillRule="evenodd" transform={`translate(${g.x} 0)`} />
      ))}
    </Svg>
  );
}

/**
 * The stacked lockup: chevron over the wordmark, with the tagline optional.
 * `size` is the mark width — the wordmark scales off it at the ratio the
 * vertical lockup uses (cap height = 19% of the mark width).
 */
export function BrandMark({
  size = 190,
  tagline = false,
  className,
}: {
  size?: number;
  tagline?: boolean;
  className?: string;
}) {
  return (
    <View className={cn("items-center", className)}>
      <ZyronMark size={size} />
      <View style={{ height: size * 0.14 }} />
      <ZyronWordmark size={size * 0.19} />
      {tagline ? (
        <Text
          className="font-semibold"
          style={{
            color: ZYRON_BLUE,
            fontSize: Math.max(9, size * 0.062),
            letterSpacing: size * 0.021,
            marginTop: size * 0.075,
          }}
        >
          TRAIN • EVOLVE • CONQUER
        </Text>
      ) : null}
    </View>
  );
}
```

### Screen-local header pattern worth extracting: `HeroIconButton` (Routine detail)

Defined inside `app/(tabs)/routines/[id].tsx` (lines 674-700) — the translucent round control used on the routine image hero (back / info) and the immersive workout (close):

```tsx
/** Translucent round control sitting on the image hero. */
function HeroIconButton({
  icon,
  label,
  onPress,
}: {
  icon: "arrow-left" | "info" | "x";
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={label}
      className="h-11 w-11 items-center justify-center rounded-full"
      style={{
        backgroundColor: "rgba(11, 14, 18, 0.55)",
        borderWidth: 1,
        borderColor: "rgba(242, 244, 247, 0.22)",
      }}
    >
      <Icon name={icon} size={20} color="#f2f4f7" />
    </Pressable>
  );
}
```

