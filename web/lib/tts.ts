"use client";

export interface SpeakOptions {
  interrupt?: boolean;
  rate?: number;
  volume?: number;
}

const MAX_QUEUE = 2;
const queue: Array<{ text: string; rate: number; volume: number }> = [];
let speaking = false;
let safetyTimer: ReturnType<typeof setTimeout> | null = null;
let cancelDelayTimer: ReturnType<typeof setTimeout> | null = null;
// Simpan referensi utterance aktif agar tidak dihapus garbage collector browser HP
let activeUtterance: SpeechSynthesisUtterance | null = null;

export function hasIndonesianVoice(): boolean {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return false;
  return window.speechSynthesis
    .getVoices()
    .some((v) => v.lang.toLowerCase().startsWith("id"));
}

function clearTimers(): void {
  if (safetyTimer !== null) {
    clearTimeout(safetyTimer);
    safetyTimer = null;
  }
  if (cancelDelayTimer !== null) {
    clearTimeout(cancelDelayTimer);
    cancelDelayTimer = null;
  }
}

function flushNext(): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  if (safetyTimer !== null) {
    clearTimeout(safetyTimer);
    safetyTimer = null;
  }
  const next = queue.shift();
  if (!next) {
    speaking = false;
    activeUtterance = null;
    return;
  }
  speaking = true;
  try {
    if (window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
    }
  } catch {
    // Abaikan
  }

  const utter = new SpeechSynthesisUtterance(next.text);
  utter.lang = "id-ID";
  utter.rate = next.rate;
  utter.volume = next.volume;

  const voices = window.speechSynthesis.getVoices();
  const idVoice = voices.find((v) => v.lang.toLowerCase().startsWith("id"));
  if (idVoice) {
    utter.voice = idVoice;
  }

  activeUtterance = utter;
  let finished = false;
  const done = () => {
    if (finished) return;
    finished = true;
    if (safetyTimer !== null) {
      clearTimeout(safetyTimer);
      safetyTimer = null;
    }
    if (activeUtterance === utter) {
      activeUtterance = null;
    }
    speaking = false;
    flushNext();
  };

  utter.onend = done;
  utter.onerror = done;
  // Pengaman jika browser HP tidak memanggil onend agar antrean tidak macet
  safetyTimer = setTimeout(done, Math.max(4000, next.text.length * 140));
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
    clearTimers();
    activeUtterance = null;
    window.speechSynthesis.cancel();
    speaking = true;
    queue.push({ text, rate, volume });
    // Jeda 60 ms agar Chrome Android tidak membatalkan utterance baru setelah cancel()
    cancelDelayTimer = setTimeout(() => {
      cancelDelayTimer = null;
      flushNext();
    }, 60);
    return;
  }

  if (queue.length >= MAX_QUEUE) {
    queue.shift();
  }
  queue.push({ text, rate, volume });
  if (!speaking) {
    flushNext();
  }
}

export function stopSpeaking(): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  queue.length = 0;
  clearTimers();
  activeUtterance = null;
  speaking = false;
  window.speechSynthesis.cancel();
}
