"use client";

import { useEffect, useRef, useState } from "react";

interface SpeechRecResultItem {
  transcript: string;
}

interface SpeechRecResult {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecResultItem;
}

interface SpeechRecEvent {
  resultIndex: number;
  results: ArrayLike<SpeechRecResult>;
}

interface SpeechRecLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((ev: SpeechRecEvent) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecCtor = new () => SpeechRecLike;

export function useLiveSpeechStt(
  active: boolean,
  onFinalText: (text: string) => void
) {
  const [interimText, setInterimText] = useState("");
  const [supported, setSupported] = useState(false);
  const onFinalRef = useRef(onFinalText);

  useEffect(() => {
    onFinalRef.current = onFinalText;
  }, [onFinalText]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const win = window as unknown as {
      SpeechRecognition?: SpeechRecCtor;
      webkitSpeechRecognition?: SpeechRecCtor;
    };
    const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Ctor) return;

    let mounted = true;
    queueMicrotask(() => {
      if (mounted) setSupported(true);
    });
    if (!active) {
      queueMicrotask(() => {
        if (mounted) setInterimText("");
      });
      return () => {
        mounted = false;
      };
    }

    const rec = new Ctor();
    rec.lang = "id-ID";
    rec.continuous = true;
    rec.interimResults = true;

    rec.onresult = (ev) => {
      let interim = "";
      for (let i = ev.resultIndex; i < ev.results.length; i += 1) {
        const res = ev.results[i];
        const txt = res[0]?.transcript?.trim() ?? "";
        if (!txt) continue;
        if (res.isFinal) {
          onFinalRef.current(txt);
          setInterimText("");
        } else {
          interim = interim ? `${interim} ${txt}` : txt;
        }
      }
      if (!interim) return;
      setInterimText(interim);
    };

    rec.onerror = () => {
      // Abaikan error sementara; onend akan mencoba mulai ulang bila masih aktif
    };

    rec.onend = () => {
      if (mounted && active) {
        try {
          rec.start();
        } catch {
          // Abaikan jika browser membatasi
        }
      }
    };

    try {
      rec.start();
    } catch {
      // Fallback ke Whisper backend jika start ditolak
    }

    return () => {
      mounted = false;
      rec.onend = null;
      try {
        rec.stop();
      } catch {
        // Abaikan
      }
    };
  }, [active]);

  return { supported, interimText };
}
