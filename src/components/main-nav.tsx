import * as Haptics from "expo-haptics";
import { router, usePathname } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Keyboard, Platform } from "react-native";
import {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ZyronMark } from "@/src/components/brand-mark";
import { ChevronPeak } from "@/src/components/ui/chevrons";
import { Icon, type IconName } from "@/src/components/ui/icon";
import { Sheet, SheetRow } from "@/src/components/ui/sheet";
import { useAuth } from "@/src/hooks/use-auth";
import { useRoutines } from "@/src/hooks/use-routines";
import { DUR, EASE_OUT, PressableScale } from "@/src/lib/motion";
import { pushInTab } from "@/src/lib/nav";
import { useRestTimer } from "@/src/providers/rest-timer-provider";
import { useColors } from "@/src/theme/colors";
import { Pressable, Text, View } from "@/src/tw";
import { AnimatedView } from "@/src/tw/animated";
import { toDateKey } from "@/src/utils/dates";
import { suggestedSlot } from "@/src/utils/meal-slots";
import { pickUpNext } from "@/src/utils/up-next";

/**
 * Zyron's navigation. There is no bottom bar: the four sections live in a
 * strip across the top (Inicio, Entrena, Comidas, Progreso) with a small
 * chevron peak that slides under the active one, the account avatar sits at
 * its right end, and the brand chevron floats bottom-right as the one
 * "do something now" button.
 *
 * The strip and the button only exist on the four section roots. The strip
 * sits in the layout flow above the screens (not over them), so scroll views
 * and their pull-to-refresh start below it and no screen has to offset for
 * it. Anything pushed on top of a root (a routine, the workout, a form,
 * settings) owns the whole screen, so sticky bottom bars there just sit above
 * BOTTOM_CLEARANCE.
 */

/** Height of the strip below the status bar. */
export const TOPNAV_HEIGHT = 52;
/** Breathing room for sticky bottom bars (there is no bar to clear any more). */
export const BOTTOM_CLEARANCE = 12;

const SECTIONS = [
  { path: "/", href: "/(tabs)", labelKey: "tabs.home" },
  { path: "/routines", href: "/(tabs)/routines", labelKey: "tabs.train" },
  { path: "/meals", href: "/(tabs)/meals", labelKey: "tabs.meals" },
  { path: "/progress", href: "/(tabs)/progress", labelKey: "tabs.progress" },
] as const;

const PEAK_WIDTH = 16;

/** Index of the section root a pathname is, or -1 for any deeper screen. */
function sectionIndex(pathname: string): number {
  const p = pathname.length > 1 ? pathname.replace(/\/$/, "") : pathname;
  return SECTIONS.findIndex((s) => s.path === p);
}

export function TopTabs() {
  const { t } = useTranslation();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { signOut } = useAuth();
  const pathname = usePathname();
  const active = sectionIndex(pathname);
  const [menuOpen, setMenuOpen] = useState(false);

  // Each label reports where it sits so the peak can slide to it. The first
  // placement is instant — sliding in from x=0 on app start would read as a bug.
  const [spots, setSpots] = useState<Record<number, { x: number; w: number }>>({});
  const peakX = useSharedValue(0);
  const placed = useRef(false);
  const spot = spots[active];
  useEffect(() => {
    if (spot == null) return;
    const target = spot.x + spot.w / 2 - PEAK_WIDTH / 2;
    if (!placed.current) {
      peakX.set(target);
      placed.current = true;
    } else {
      peakX.set(withTiming(target, { duration: DUR.base, easing: EASE_OUT }));
    }
  }, [spot, peakX]);
  const peakStyle = useAnimatedStyle(() => ({ transform: [{ translateX: peakX.value }] }));

  if (active < 0) return null;

  // Home's top edge is the cobalt field, so the strip is cobalt there too and
  // the field runs seamlessly under it.
  const onField = active === 0;
  const activeColor = onField ? colors.onAccent : colors.contentPrimary;
  const idleColor = onField ? colors.onFieldDim : colors.contentTertiary;

  return (
    <>
      <View
        accessibilityRole="tablist"
        style={{
          height: insets.top + TOPNAV_HEIGHT,
          paddingTop: insets.top,
          paddingHorizontal: 16,
          flexDirection: "row",
          alignItems: "center",
          backgroundColor: onField ? colors.brandPrimary : colors.brandDark,
          // A masthead rule: the peak rests on it. Home has none (cobalt runs on).
          borderBottomWidth: onField ? 0 : 1,
          borderBottomColor: colors.border,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 16, height: TOPNAV_HEIGHT }}>
          {SECTIONS.map((section, i) => {
            const focused = i === active;
            return (
              <Pressable
                key={section.path}
                accessibilityRole="tab"
                accessibilityState={{ selected: focused }}
                hitSlop={{ left: 6, right: 6 }}
                onLayout={(e) => {
                  const { x, width } = e.nativeEvent.layout;
                  setSpots((prev) =>
                    prev[i]?.x === x && prev[i]?.w === width ? prev : { ...prev, [i]: { x, w: width } },
                  );
                }}
                onPress={() => {
                  if (focused) return;
                  Haptics.selectionAsync().catch(() => {});
                  router.navigate(section.href);
                }}
                style={{ height: TOPNAV_HEIGHT, justifyContent: "center" }}
              >
                <Text
                  className="font-bold"
                  style={{ fontSize: 14.5, color: focused ? activeColor : idleColor }}
                  numberOfLines={1}
                >
                  {t(section.labelKey)}
                </Text>
              </Pressable>
            );
          })}
          {/* Sliding marker under the active label */}
          <AnimatedView
            pointerEvents="none"
            style={[{ position: "absolute", left: 0, bottom: onField ? 4 : 0 }, peakStyle]}
          >
            <ChevronPeak width={PEAK_WIDTH} color={onField ? colors.onAccent : colors.brandPrimaryDark} />
          </AnimatedView>
        </View>

        <View style={{ flex: 1 }} />

        <Pressable
          onPress={() => setMenuOpen(true)}
          accessibilityRole="button"
          accessibilityLabel={t("home.menuTitle")}
          className="items-center justify-center rounded-full"
          style={{
            width: 38,
            height: 38,
            backgroundColor: onField ? "rgba(255,255,255,0.18)" : "transparent",
            borderWidth: onField ? 0 : 1,
            borderColor: colors.borderStrong,
          }}
        >
          <Icon name="user" size={19} color={onField ? colors.onAccent : colors.contentPrimary} />
        </Pressable>
      </View>

      <Sheet isOpen={menuOpen} onClose={() => setMenuOpen(false)} title={t("home.menuTitle")}>
        <SheetRow
          icon="user"
          title={t("tabs.profile")}
          divider={false}
          onPress={() => {
            setMenuOpen(false);
            router.push("/(tabs)/profile");
          }}
        />
        <SheetRow
          icon="settings"
          title={t("settings.title")}
          onPress={() => {
            setMenuOpen(false);
            router.push("/(tabs)/settings");
          }}
        />
        <SheetRow
          icon="log-out"
          title={t("auth.signOut")}
          destructive
          onPress={() => {
            setMenuOpen(false);
            signOut();
          }}
        />
      </Sheet>
    </>
  );
}

function useKeyboardVisible(): boolean {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const ios = Platform.OS === "ios";
    const show = Keyboard.addListener(ios ? "keyboardWillShow" : "keyboardDidShow", () =>
      setVisible(true),
    );
    const hide = Keyboard.addListener(ios ? "keyboardWillHide" : "keyboardDidHide", () =>
      setVisible(false),
    );
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return visible;
}

/**
 * The brand chevron as the single "do something now" button: floats
 * bottom-right on the four section roots and opens the quick actions. It
 * lifts above a running rest timer and steps aside for the keyboard.
 */
export function QuickActionButton() {
  const { t } = useTranslation();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const rest = useRestTimer();
  const keyboard = useKeyboardVisible();
  const [open, setOpen] = useState(false);
  const visible = sectionIndex(pathname) >= 0 && !keyboard;

  return (
    <>
      {visible && (
        <PressableScale
          onPress={() => setOpen(true)}
          haptic
          scaleTo={0.92}
          accessibilityRole="button"
          accessibilityLabel={t("tabs.quick")}
          style={{
            position: "absolute",
            right: 16,
            bottom: insets.bottom + 16 + (rest.running ? 92 : 0),
            zIndex: 20,
          }}
        >
          <View
            style={{
              width: 60,
              height: 60,
              borderRadius: 22,
              backgroundColor: colors.brandPrimary,
              alignItems: "center",
              justifyContent: "center",
              shadowColor: "#000",
              shadowOffset: { width: 0, height: 6 },
              shadowOpacity: 0.3,
              shadowRadius: 14,
              elevation: 10,
            }}
          >
            <ZyronMark size={26} color={colors.onAccent} />
          </View>
        </PressableScale>
      )}
      <QuickActions open={open} onClose={() => setOpen(false)} />
    </>
  );
}

/**
 * What the brand button opens: the three things people open the app to do,
 * each one tap from anywhere. The first row names the session that is next,
 * so the button answers "what should I do now?" instead of just listing.
 */
function QuickActions({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  const { assignedRoutines, myRoutines } = useRoutines();
  const upNext = pickUpNext(assignedRoutines, myRoutines);

  const go = (fn: () => void) => () => {
    onClose();
    fn();
  };

  const rows: {
    key: string;
    icon: IconName;
    title: string;
    hint: string;
    primary?: boolean;
    onPress: () => void;
  }[] = [
    {
      key: "train",
      icon: "dumbbell",
      primary: true,
      title: t("quick.startWorkout"),
      hint: upNext != null ? upNext.routine.name : t("quick.pickRoutine"),
      onPress: go(() =>
        upNext != null
          ? pushInTab("/(tabs)/routines", () => router.push(`/(tabs)/routines/${upNext.routine.id}`))
          : router.push("/(tabs)/routines"),
      ),
    },
    {
      key: "meal",
      icon: "camera",
      title: t("quick.logMeal"),
      hint: t("quick.logMealHint", { slot: t(`meals.${suggestedSlot()}`).toLowerCase() }),
      onPress: go(() =>
        pushInTab("/(tabs)/meals", () =>
          router.push({
            pathname: "/(tabs)/meals/create",
            params: { mealType: suggestedSlot(), date: toDateKey() },
          }),
        ),
      ),
    },
    {
      key: "weight",
      icon: "scale",
      title: t("quick.logWeight"),
      hint: t("quick.logWeightHint"),
      onPress: go(() => router.push("/(tabs)/progress")),
    },
  ];

  return (
    <Sheet isOpen={open} onClose={onClose} title={t("quick.title")}>
      {rows.map((row, i) => (
        <SheetRow
          key={row.key}
          icon={row.icon}
          title={row.title}
          hint={row.hint}
          primary={row.primary}
          divider={i > 0}
          onPress={row.onPress}
        />
      ))}
    </Sheet>
  );
}
