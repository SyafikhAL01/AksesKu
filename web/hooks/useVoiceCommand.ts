"use client";

import { useEffect, useRef, useState } from "react";

interface UseVoiceCommandOptions {
  enabled: boolean;
  onStartCommand: () => void;
  onStopCommand: () => void;
}

interface SpeechRecLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecCtor = new () => SpeechRecLike;

export function useVoiceCommand({
  enabled,
  onStartCommand,
  onStopCommand,
}: UseVoiceCommandOptions) {
  const [supported, setSupported] = useState(false);
  const startRef = useRef(onStartCommand);
  const stopRef = useRef(onStopCommand);

  useEffect(() => {
    startRef.current = onStartCommand;
    stopRef.current = onStopCommand;
  }, [onStartCommand, onStopCommand]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const win = window as unknown as {
      SpeechRecognition?: SpeechRecCtor;
      webkitSpeechRecognition?: SpeechRecCtor;
    };
    const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Ctor) return;

    // Penanda dukungan peramban sebagai peningkatan progresif (TN-08, PRD 19.8)
    let active = true;
    queueMicrotask(() => {
      if (active) setSupported(true);
    });
    if (!enabled) {
      return () => {
        active = false;
      };
    }

    const rec = new Ctor();
    rec.lang = "id-ID";
    rec.continuous = true;
    rec.interimResults = false;

    rec.onresult = (ev) => {
      const last = ev.results[ev.results.length - 1];
      const text = (last?.[0]?.transcript || "").toLowerCase().trim();
      if (text.includes("berhenti")) {
        stopRef.current();
      } else if (text.includes("mulai")) {
        startRef.current();
      }
    };

    rec.onerror = () => {
      // Abaikan diam-diam; tombol tetap jalur utama (PRD 19.8)
    };

    rec.onend = () => {
      if (active && enabled) {
        try {
          rec.start();
        } catch {
          // Abaikan jika belum ada izin mikrofon
        }
      }
    };

    try {
      rec.start();
    } catch {
      // Abaikan jika peramban menunda hingga gestur/izin
    }

    return () => {
      active = false;
      rec.onend = null;
      try {
        rec.stop();
      } catch {
        // Abaikan
      }
    };
  }, [enabled]);

  return { supported };
}
