import { router, Tabs } from "expo-router";
import React from "react";
import { useTranslation } from "react-i18next";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { BOTTOM_CLEARANCE, QuickActionButton, TopTabs } from "@/src/components/main-nav";
import { RestTimerBar } from "@/src/components/rest-timer-bar";
import { Icon } from "@/src/components/ui/icon";
import { useColors } from "@/src/theme/colors";
import { Pressable, View } from "@/src/tw";

export default function TabsLayout() {
  const colors = useColors();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  // No bottom bar any more: the rest countdown sits just above the safe area.
  const restBarBottom = BOTTOM_CLEARANCE + insets.bottom;
  return (
    <View className="flex-1">
    {/* Section strip (top). In flow, so the scenes below start under it; it
        renders nothing off the four section roots. */}
    <TopTabs />
    <View className="flex-1">
    <Tabs
      // Navigation is the top strip + floating chevron (main-nav.tsx); the
      // navigator itself draws no bar.
      tabBar={() => null}
      screenOptions={{
        animation: "shift",
        // Native scene container — themed so tab switches never flash
        // white in dark mode
        sceneStyle: { backgroundColor: colors.brandDark },
        headerStyle: { backgroundColor: colors.brandDark },
        headerTintColor: colors.contentPrimary,
        headerShadowVisible: false,
        headerTitleStyle: { fontFamily: "Unbounded_600SemiBold", fontSize: 15 },
      }}
    >
      <Tabs.Screen name="index" options={{ title: t("tabs.home"), headerShown: false }} />
      <Tabs.Screen name="routines" options={{ title: t("tabs.routines"), headerShown: false }} />
      <Tabs.Screen name="meals" options={{ title: t("tabs.meals"), headerShown: false }} />
      <Tabs.Screen name="progress" options={{ title: t("tabs.progress"), headerShown: false }} />
      {/* Profile and settings are not sections — they sit behind the avatar in
          the top strip (href: null). Tabs headers have no native back button,
          so settings provides one. */}
      <Tabs.Screen name="profile" options={{ href: null, title: t("tabs.profile"), headerShown: false }} />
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
    </View>

    {/* Floats over every tab screen. Renders nothing when no rest is running. */}
    <RestTimerBar bottom={restBarBottom} />

    {/* Chevron quick-action (bottom-right), only on the four section roots. */}
    <QuickActionButton />
    </View>
  );
}
