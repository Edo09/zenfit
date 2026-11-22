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
        headerTitleStyle: { fontFamily: "Unbounded_600SemiBold", fontSize: 15 },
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
      <Stack.Screen
        name="ai-plan"
        options={{
          title: t("aiNutrition.screenTitle"),
          presentation: "modal",
          ...(Platform.OS === "android" && { animation: "slide_from_bottom" as const }),
        }}
      />
    </Stack>
  );
}
