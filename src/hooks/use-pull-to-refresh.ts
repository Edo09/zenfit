import { useCallback, useState } from "react";

/**
 * Drives a RefreshControl from the user's own pull, not from every fetch.
 *
 * react-query's `isRefetching` is true for ANY fetch while data is on screen —
 * a focus refresh, a realtime invalidation, an outbox flush. Feeding it
 * straight into RefreshControl made Android show the pull-to-refresh spinner
 * whenever something refreshed quietly in the background, including on every
 * tab switch.
 *
 * `busy` is the screen's existing "something is fetching" flag. The spinner
 * shows only while the user has pulled AND a fetch is actually running, so a
 * pull while offline (the fetch pauses and `busy` drops) still snaps back
 * instead of spinning until the network returns.
 *
 * `refresh` should return the promise of the work it starts, so the pulled
 * state clears when that work settles.
 */
export function usePullToRefresh(refresh: () => unknown, busy: boolean) {
  const [pulled, setPulled] = useState(false);

  const onRefresh = useCallback(() => {
    setPulled(true);
    Promise.resolve(refresh())
      .catch(() => {})
      .finally(() => setPulled(false));
  }, [refresh]);

  return { refreshing: pulled && busy, onRefresh };
}
