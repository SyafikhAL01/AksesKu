"use client";

export interface SpeakOptions {
  interrupt?: boolean;
  rate?: number;
  volume?: number;
}

const MAX_QUEUE = 2;
const queue: Array<{ text: string; rate: number; volume: number }> = [];
let speaking = false;
let warnedMissingIdVoice = false;

export function hasIndonesianVoice(): boolean {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return false;
  return window.speechSynthesis
    .getVoices()
    .some((v) => v.lang.toLowerCase().startsWith("id"));
}

function flushNext(): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  const next = queue.shift();
  if (!next) {
    speaking = false;
    return;
  }
  speaking = true;
  const utter = new SpeechSynthesisUtterance(next.text);
  utter.lang = "id-ID";
  utter.rate = next.rate;
  utter.volume = next.volume;

  const voices = window.speechSynthesis.getVoices();
  const idVoice = voices.find((v) => v.lang.toLowerCase().startsWith("id"));
  if (idVoice) {
    utter.voice = idVoice;
  } else if (voices.length > 0 && !warnedMissingIdVoice) {
    warnedMissingIdVoice = true;
  }

  utter.onend = () => flushNext();
  utter.onerror = () => flushNext();
  window.speechSynthesis.speak(utter);
}

export function speak(text: string, options: SpeakOptions = {}): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window) || !text.trim()) {
    return;
  }
  const rate = options.rate ?? 1.0;
  const volume = options.volume ?? 1.0;

  if (options.interrupt) {
    queue.length = 0;
    window.speechSynthesis.cancel();
    speaking = false;
    queue.push({ text, rate, volume });
    flushNext();
    return;
  }

  if (queue.length >= MAX_QUEUE) {
    queue.shift();
  }
  queue.push({ text, rate, volume });
  if (!speaking && !window.speechSynthesis.speaking) {
    flushNext();
  }
}

export function stopSpeaking(): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  queue.length = 0;
  speaking = false;
  window.speechSynthesis.cancel();
}
