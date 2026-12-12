"use client";

import { useCallback } from "react";

export const DANGER_PATTERN = [200, 100, 200];
export const USER_CALLED_PATTERN = [300, 150, 300, 150, 300];

export function useVibrate(enabled = true) {
  const supported =
    typeof navigator !== "undefined" && typeof navigator.vibrate === "function";

  const vibrate = useCallback(
    (pattern: number | number[]) => {
      if (!enabled || !supported) return;
      try {
        navigator.vibrate(pattern);
      } catch {
        // Fallback diam-diam bila peramban menolak (SP-02, R-01)
      }
    },
    [enabled, supported]
  );

  return { supported, vibrate };
}
