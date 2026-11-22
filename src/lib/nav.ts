import { router } from "expo-router";

/**
 * Open a detail screen that lives inside another tab's own stack.
 *
 * Seed the target tab's stack with its index first, then push the detail on
 * the next tick — pushing both in the same tick gets coalesced into a single
 * history entry (no parent screen, no back button).
 */
export function pushInTab(
  tab: "/(tabs)/meals" | "/(tabs)/routines" | "/(tabs)/progress",
  go: () => void,
) {
  router.push(tab);
  setTimeout(go, 0);
}
