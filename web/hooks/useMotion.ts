"use client";

import { useEffect, useRef, useState } from "react";

export type MotionState = "diam" | "bergerak";

/**
 * Mendeteksi apakah pengguna sedang diam atau berjalan/bergerak secara real-time
 * memakai sensor akselerometer perangkat (DeviceMotionEvent, tanpa GPS).
 */
export function useMotion(active: boolean): MotionState {
  const [state, setState] = useState<MotionState>("diam");
  const lastMoveRef = useRef(0);

  useEffect(() => {
    if (!active || typeof window === "undefined" || !("DeviceMotionEvent" in window)) {
      return;
    }

    function onMotion(ev: DeviceMotionEvent) {
      const acc = ev.acceleration ?? ev.accelerationIncludingGravity;
      if (!acc) return;
      const x = acc.x ?? 0;
      const y = acc.y ?? 0;
      const z = acc.z ?? 0;
      // Jika pakai acceleration (tanpa gravitasi), ambang ~0.6 m/s^2; dengan gravitasi selisih dari 9.81
      const mag = Math.sqrt(x * x + y * y + z * z);
      const delta = ev.acceleration ? mag : Math.abs(mag - 9.81);
      if (delta > 0.7) {
        lastMoveRef.current = Date.now();
        setState("bergerak");
      } else if (Date.now() - lastMoveRef.current > 2000) {
        setState("diam");
      }
    }

    window.addEventListener("devicemotion", onMotion);
    return () => window.removeEventListener("devicemotion", onMotion);
  }, [active]);

  return active ? state : "diam";
}
