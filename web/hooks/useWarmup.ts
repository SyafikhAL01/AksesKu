"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { loadAiConfig } from "@/lib/config";
import { speak } from "@/lib/tts";

export type ServerHealthState = "loading" | "ready" | "busy" | "unavailable";

const POLL_INTERVAL_MS = 2_000;
const MAX_LOADING_MS = 90_000;

export function useWarmup(announce = true) {
  const [status, setStatus] = useState<ServerHealthState>("loading");
  const [wsUrl, setWsUrl] = useState<string | null>(null);
  const lastAnnounced = useRef<ServerHealthState | null>(null);
  const [attempt, setAttempt] = useState(0);

  const announceState = useCallback(
    (next: ServerHealthState) => {
      if (!announce || lastAnnounced.current === next) return;
      lastAnnounced.current = next;
      if (next === "loading") speak("Sedang menyiapkan, mohon tunggu.");
      else if (next === "ready") speak("Siap digunakan.");
      else if (next === "busy") speak("Server sedang penuh, coba lagi sebentar.");
      else speak("Server tidak tersedia.");
    },
    [announce]
  );

  const retry = useCallback(() => {
    lastAnnounced.current = null;
    setStatus("loading");
    setAttempt((a) => a + 1);
  }, []);

  useEffect(() => {
    let active = true;
    const startedAt = Date.now();
    let timer: ReturnType<typeof setTimeout> | null = null;

    async function poll(forceConfig = false) {
      if (!active) return;
      try {
        const cfg = await loadAiConfig(forceConfig);
        if (!active) return;
        setWsUrl(cfg.wsUrl);

        const res = await fetch(`${cfg.httpUrl.replace(/\/$/, "")}/health`, {
          cache: "no-store",
        });
        if (!res.ok) throw new Error("Health check gagal");
        const body = (await res.json()) as {
          status: "loading" | "ready";
          active_sessions: number;
          max_sessions: number;
        };
        if (!active) return;

        if (body.status === "loading") {
          if (Date.now() - startedAt >= MAX_LOADING_MS) {
            setStatus("unavailable");
            announceState("unavailable");
            return;
          }
          setStatus("loading");
          announceState("loading");
          timer = setTimeout(() => poll(false), POLL_INTERVAL_MS);
        } else if (body.active_sessions >= body.max_sessions) {
          setStatus("busy");
          announceState("busy");
          timer = setTimeout(() => poll(false), POLL_INTERVAL_MS);
        } else {
          setStatus("ready");
          announceState("ready");
        }
      } catch {
        if (!active) return;
        if (!forceConfig) {
          // Coba baca ulang app_config satu kali bila koneksi gagal (PRD 5.4.3)
          poll(true);
          return;
        }
        setStatus("unavailable");
        announceState("unavailable");
      }
    }

    poll(false);
    return () => {
      active = false;
      if (timer) clearTimeout(timer);
    };
  }, [attempt, announceState]);

  return { status, wsUrl, retry };
}
