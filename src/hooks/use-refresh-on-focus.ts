import { useQueryClient, type QueryKey } from "@tanstack/react-query";
import { useFocusEffect } from "expo-router";
import { useCallback, useRef } from "react";
import { InteractionManager } from "react-native";

/**
 * Quietly brings a tab's data up to date when the tab regains focus.
 *
 * Tabs stay mounted, so switching back never remounts or re-queries by itself:
 * the screen paints straight from the cache. This only decides whether that
 * cache is worth refreshing, and keeps the refresh out of the user's way:
 *
 *  - Only queries that are STALE (older than their `staleTime`) are refetched.
 *    Calling a query's `refetch()` ignores staleTime, so every switch used to
 *    re-download the full meals / logs / routines lists even when they had been
 *    fetched a moment earlier.
 *  - It waits for the tab transition to settle (`runAfterInteractions`), so the
 *    request and cache work never compete with the animation. Switching away
 *    again before then cancels it, so quick back-and-forth never piles up
 *    requests.
 *  - It is silent. Background fetches must not drive a RefreshControl — only a
 *    deliberate pull does (see `usePullToRefresh`).
 *
 * Skips the initial focus — `useQuery` already fetches on mount.
 *
 * `queryKeys` are prefixes, e.g. `["meals"]`, so they match whichever user is
 * cached (same convention as the invalidations).
 */
export function useRefreshOnFocus(queryKeys: readonly QueryKey[]) {
  const queryClient = useQueryClient();
  const firstTime = useRef(true);
  // Stable primitive so the effect doesn't re-arm when a caller builds a fresh
  // array literal each render.
  const keyId = JSON.stringify(queryKeys);

  useFocusEffect(
    useCallback(() => {
      if (firstTime.current) {
        firstTime.current = false;
        return;
      }
      const task = InteractionManager.runAfterInteractions(() => {
        for (const queryKey of JSON.parse(keyId) as QueryKey[]) {
          void queryClient.refetchQueries({ queryKey, type: "active", stale: true });
        }
      });
      return () => task.cancel();
    }, [keyId, queryClient]),
  );
}
