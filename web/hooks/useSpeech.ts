"use client";

import { useCallback } from "react";
import { speak as ttsSpeak, stopSpeaking, type SpeakOptions } from "@/lib/tts";

export function useSpeech(defaultRate = 1.0, defaultVolume = 1.0) {
  const speak = useCallback(
    (text: string, options: SpeakOptions = {}) => {
      ttsSpeak(text, {
        rate: options.rate ?? defaultRate,
        volume: options.volume ?? defaultVolume,
        interrupt: options.interrupt,
      });
    },
    [defaultRate, defaultVolume]
  );

  const stop = useCallback(() => {
    stopSpeaking();
  }, []);

  return { speak, stop };
}
