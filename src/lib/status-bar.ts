import { useFocusEffect } from "expo-router";
import { setStatusBarStyle } from "expo-status-bar";
import { useCallback } from "react";

import { useThemeScheme } from "@/src/theme/theme-store";

/**
 * Keep the status-bar icons light while a screen is focused. Use it on
 * screens whose top edge is a cobalt field: the root `<StatusBar style="auto">`
 * would draw dark icons there in light mode (3.6:1 on cobalt). The previous
 * style is restored on blur from the effective scheme. No-op on web.
 */
export function useLightStatusBar() {
  const scheme = useThemeScheme();
  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle("light");
      return () => setStatusBarStyle(scheme === "dark" ? "light" : "dark");
    }, [scheme]),
  );
}
