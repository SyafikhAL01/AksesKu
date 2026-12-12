"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { loadAiConfig } from "@/lib/config";
import type { ClientMessage, Mode, ServerMessage, StartSettings } from "@/lib/protocol";
import { supabase } from "@/lib/supabase";

export type SocketStatus = "idle" | "connecting" | "ready" | "busy" | "reconnecting" | "unavailable";

const RECONNECT_DELAYS_MS = [1000, 2000, 4000, 8000, 15000];

interface UseAiSocketOptions {
  mode: Mode;
  onMessage: (msg: ServerMessage) => void;
  onStatusChange?: (status: SocketStatus) => void;
}

export function useAiSocket({ mode, onMessage, onStatusChange }: UseAiSocketOptions) {
  const [status, setStatus] = useState<SocketStatus>("idle");
  const wsRef = useRef<WebSocket | null>(null);
  const pingRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const manualStopRef = useRef(false);
  const retriesRef = useRef(0);
  const settingsRef = useRef<StartSettings>({});
  const onMessageRef = useRef(onMessage);
  const connectInternalRef = useRef<(s: StartSettings, force?: boolean) => void>(() => {});
  useEffect(() => {
    onMessageRef.current = onMessage;
  }, [onMessage]);

  const updateStatus = useCallback(
    (next: SocketStatus) => {
      setStatus(next);
      onStatusChange?.(next);
    },
    [onStatusChange]
  );

  const cleanupSocket = useCallback(() => {
    if (pingRef.current) {
      clearInterval(pingRef.current);
      pingRef.current = null;
    }
    if (wsRef.current) {
      wsRef.current.onopen = null;
      wsRef.current.onmessage = null;
      wsRef.current.onerror = null;
      wsRef.current.onclose = null;
      wsRef.current.close();
      wsRef.current = null;
    }
  }, []);

  const connectInternal = useCallback(
    async (startSettings: StartSettings, forceRefreshConfig = false) => {
      cleanupSocket();
      updateStatus(retriesRef.current > 0 ? "reconnecting" : "connecting");

      try {
        const [{ wsUrl }, { data: sessionData }] = await Promise.all([
          loadAiConfig(forceRefreshConfig),
          supabase.auth.getSession(),
        ]);
        const token = sessionData.session?.access_token;
        if (!token) throw new Error("Sesi tidak ditemukan");

        const url = `${wsUrl.replace(/\/$/, "")}/ws/${mode}`;
        const ws = new WebSocket(url);
        wsRef.current = ws;

        ws.onopen = () => {
          const authMsg: ClientMessage = { type: "auth", token };
          const startMsg: ClientMessage = { type: "start", mode, settings: startSettings };
          ws.send(JSON.stringify(authMsg));
          ws.send(JSON.stringify(startMsg));
          pingRef.current = setInterval(() => {
            if (ws.readyState === WebSocket.OPEN) {
              ws.send(JSON.stringify({ type: "ping" }));
            }
          }, 15_000);
        };

        ws.onmessage = (ev) => {
          try {
            const parsed = JSON.parse(String(ev.data)) as ServerMessage;
            if (!parsed || typeof parsed.type !== "string") return;
            if (parsed.type === "ready") {
              retriesRef.current = 0;
              updateStatus("ready");
            } else if (parsed.type === "busy") {
              manualStopRef.current = true;
              updateStatus("busy");
            }
            onMessageRef.current(parsed);
          } catch {
            // abaikan pesan tidak dikenal (PRD 19.7)
          }
        };

        ws.onclose = () => {
          if (pingRef.current) {
            clearInterval(pingRef.current);
            pingRef.current = null;
          }
          if (manualStopRef.current) {
            updateStatus("idle");
            return;
          }
          const idx = retriesRef.current;
          if (idx >= RECONNECT_DELAYS_MS.length) {
            updateStatus("unavailable");
            return;
          }
          retriesRef.current += 1;
          updateStatus("reconnecting");
          const jitter = Math.floor(Math.random() * 400);
          reconnectTimerRef.current = setTimeout(() => {
            connectInternalRef.current(settingsRef.current, true);
          }, RECONNECT_DELAYS_MS[idx] + jitter);
        };
      } catch {
        updateStatus("unavailable");
      }
    },
    [cleanupSocket, mode, updateStatus]
  );

  useEffect(() => {
    connectInternalRef.current = connectInternal;
  }, [connectInternal]);

  const connect = useCallback(
    (startSettings: StartSettings = {}) => {
      manualStopRef.current = false;
      retriesRef.current = 0;
      settingsRef.current = startSettings;
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
      connectInternal(startSettings, false);
    },
    [connectInternal]
  );

  const send = useCallback((msg: ClientMessage): boolean => {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) return false;
    if (ws.bufferedAmount > 200 * 1024 && msg.type === "frame") {
      return false; // tekanan balik (PRD 19.6)
    }
    ws.send(JSON.stringify(msg));
    return true;
  }, []);

  const disconnect = useCallback(() => {
    manualStopRef.current = true;
    if (reconnectTimerRef.current) {
      clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: "stop" }));
    }
    cleanupSocket();
    updateStatus("idle");
  }, [cleanupSocket, updateStatus]);

  useEffect(() => {
    return () => {
      manualStopRef.current = true;
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
      cleanupSocket();
    };
  }, [cleanupSocket]);

  return { status, connect, send, disconnect };
}
