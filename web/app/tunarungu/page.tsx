"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { BigButton } from "@/components/BigButton";
import { PageShell } from "@/components/PageShell";
import { ServerStatus } from "@/components/ServerStatus";
import { TranscriptLine } from "@/components/TranscriptLine";
import { useAiSocket } from "@/hooks/useAiSocket";
import { useLiveSpeechStt } from "@/hooks/useLiveSpeechStt";
import { useMicrophone } from "@/hooks/useMicrophone";
import { useRequireSession, type Profile, type UserSettings } from "@/hooks/useRequireSession";
import { USER_CALLED_PATTERN, useVibrate } from "@/hooks/useVibrate";
import { useWarmup } from "@/hooks/useWarmup";
import type { ServerMessage } from "@/lib/protocol";
import { supabase } from "@/lib/supabase";

interface LineItem {
  id: string;
  speakerLabel: string;
  speakerId: string | null;
  text: string;
  timeLabel: string;
  userCalled: boolean;
}

function formatOffsetMs(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const m = String(Math.floor(totalSec / 60)).padStart(2, "0");
  const s = String(totalSec % 60).padStart(2, "0");
  return `${m}:${s}`;
}

function speakerIndexFromLabel(label: string, allLabels: string[]): number {
  const m = /(\d+)/.exec(label);
  if (m) return Math.max(0, Number(m[1]) - 1);
  const idx = allLabels.indexOf(label);
  return idx >= 0 ? idx : 0;
}

function TunarunguContent({
  profile,
  initialSettings,
}: {
  profile: Profile;
  initialSettings: UserSettings | null;
}) {
  const { status: healthStatus, retry: retryHealth } = useWarmup(false);

  const [fontScale, setFontScale] = useState(initialSettings ? Number(initialSettings.font_scale) : 1.25);
  const [running, setRunning] = useState(false);
  const [lines, setLines] = useState<LineItem[]>([]);
  const [registeredOnly, setRegisteredOnly] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [autoScroll, setAutoScroll] = useState(true);
  const logContainerRef = useRef<HTMLDivElement | null>(null);
  const { vibrate } = useVibrate(initialSettings ? Boolean(initialSettings.vibration_enabled) : true);

  useEffect(() => {
    const el = logContainerRef.current;
    if (autoScroll && el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [lines, autoScroll]);

  function handleLogScroll() {
    const el = logContainerRef.current;
    if (!el) return;
    const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 24;
    setAutoScroll(atBottom);
  }

  function scrollToLatest() {
    const el = logContainerRef.current;
    if (el) el.scrollTop = el.scrollHeight;
    setAutoScroll(true);
  }

  function formatTranscriptText(): string {
    return visibleLines
      .map((l) => `[${l.timeLabel}] ${l.speakerLabel}: ${l.text}`)
      .join("\n");
  }

  async function handleCopyTranscript() {
    const text = formatTranscriptText();
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setStatusMsg("Transkrip disalin ke papan klip.");
    } catch {
      setStatusMsg("Gagal menyalin otomatis. Pilih teks secara manual.");
    }
  }

  function handleDownloadTranscript() {
    const text = formatTranscriptText();
    if (!text) return;
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, "0");
    const filename = `transkrip-${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}.txt`;
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  const handleServerMessage = useCallback((msg: ServerMessage) => {
    if (msg.type === "transcript") {
      if (msg.user_called) vibrate(USER_CALLED_PATTERN);
      setLines((prev) => [
        ...prev,
        {
          id: `${msg.seq}-${msg.start_ms}`,
          speakerLabel: msg.speaker_label,
          speakerId: msg.speaker_id,
          text: msg.text,
          timeLabel: formatOffsetMs(msg.start_ms),
          userCalled: msg.user_called,
        },
      ]);
    } else if (msg.type === "busy" || msg.type === "error" || msg.type === "notice") {
      setStatusMsg(msg.message);
      if (msg.type === "busy") setRunning(false);
    }
  }, [vibrate]);

  const { status: socketStatus, connect, send, disconnect } = useAiSocket({
    mode: "tunarungu",
    onMessage: handleServerMessage,
    onStatusChange: (next) => {
      if (next === "reconnecting") setStatusMsg("Koneksi terputus, mencoba menyambung lagi.");
      else if (next === "unavailable") {
        setStatusMsg("Server tidak tersedia.");
        setRunning(false);
      }
    },
  });

  const { error: micError, startMicrophone, stopMicrophone } = useMicrophone({
    chunkSeconds: 2,
    onAudioChunk: (seq, data) => {
      send({ type: "audio", seq, sample_rate: 16000, data });
    },
  });

  const { supported: liveSttSupported, interimText } = useLiveSpeechStt(
    running,
    useCallback(
      (text: string) => {
        send({ type: "speech_text", text });
      },
      [send]
    )
  );

  async function handleToggle() {
    if (running) {
      disconnect();
      stopMicrophone();
      setRunning(false);
      setStatusMsg("Transkripsi dihentikan.");
      return;
    }

    setStatusMsg(null);
    const ok = await startMicrophone();
    if (!ok) return;

    supabase.from("profiles").update({ last_mode: "tunarungu" }).eq("id", profile.id).then();
    connect({ chunk_seconds: 2, sample_rate: 16000 });
    setRunning(true);
  }

  function updateFontScale(next: number) {
    const clamped = Math.min(2.0, Math.max(1.0, Number(next.toFixed(2))));
    setFontScale(clamped);
    supabase.from("settings").update({ font_scale: clamped }).eq("user_id", profile.id).then();
  }

  const visibleLines = registeredOnly ? lines.filter((l) => l.speakerId !== null) : lines;

  return (
    <PageShell title="Mode Tunarungu">
      <ServerStatus status={healthStatus} onRetry={retryHealth} />

      <BigButton size="large" onClick={handleToggle}>
        {running ? "Berhenti" : "Mulai"}
      </BigButton>

      <div className="flex items-center justify-between rounded-xl bg-surface p-4">
        <span className="font-bold">Ukuran huruf: {fontScale.toFixed(2)}x</span>
        <div className="flex gap-2">
          <button
            type="button"
            aria-label="Perkecil ukuran huruf"
            onClick={() => updateFontScale(fontScale - 0.15)}
            className="min-h-[48px] min-w-[48px] rounded-lg border-2 border-text-muted font-bold cursor-pointer"
          >
            -
          </button>
          <button
            type="button"
            aria-label="Perbesar ukuran huruf"
            onClick={() => updateFontScale(fontScale + 0.15)}
            className="min-h-[48px] min-w-[48px] rounded-lg border-2 border-text-muted font-bold cursor-pointer"
          >
            +
          </button>
        </div>
      </div>

      <label className="flex min-h-[48px] cursor-pointer items-center justify-between gap-3 rounded-xl bg-surface px-4 py-2">
        <span className="text-sm font-bold text-text">
          Hanya pembicara terdaftar
        </span>
        <input
          type="checkbox"
          checked={registeredOnly}
          onChange={(e) => setRegisteredOnly(e.target.checked)}
          className="h-5 w-5"
        />
      </label>

      {(micError || statusMsg) && (
        <p role="alert" className="rounded-xl border-2 border-danger bg-surface p-3 font-bold text-danger">
          {micError || statusMsg}
        </p>
      )}

      <p className="text-sm text-text-muted">
        Status koneksi AI: {socketStatus}
        {liveSttSupported ? " · Mode cepat real-time aktif" : " · Mode Whisper lokal"}
      </p>

      <div
        ref={logContainerRef}
        onScroll={handleLogScroll}
        role="log"
        aria-live="polite"
        aria-label="Hasil transkrip langsung"
        className="flex min-h-[40dvh] max-h-[54dvh] flex-col gap-3 overflow-y-auto rounded-2xl border border-text-muted/30 bg-bg/60 p-3"
        style={{ fontSize: `${Math.round(18 * fontScale)}px` }}
      >
        {visibleLines.length === 0 ? (
          <p className="rounded-xl bg-surface p-4 text-base text-text-muted">
            {registeredOnly && lines.length > 0
              ? "Belum ada ucapan dari pembicara terdaftar."
              : "Belum ada ucapan. Tekan Mulai untuk memulai transkripsi."}
          </p>
        ) : (
          visibleLines.map((line) => {
            const uniqueLabels = Array.from(new Set(visibleLines.map((l) => l.speakerLabel)));
            const idx = speakerIndexFromLabel(line.speakerLabel, uniqueLabels);
            const alignRight =
              line.speakerId !== null ||
              line.speakerLabel.toLowerCase() === profile.display_name.toLowerCase() ||
              idx % 2 === 1;
            return (
              <TranscriptLine
                key={line.id}
                speakerLabel={line.speakerLabel}
                speakerIndex={idx}
                text={line.text}
                timeLabel={line.timeLabel}
                userCalled={line.userCalled}
                alignRight={alignRight}
              />
            );
          })
        )}
        {interimText && (
          <div className="flex w-full justify-start">
            <p className="max-w-[85%] rounded-2xl border-2 border-dashed border-primary/60 bg-surface/80 px-3.5 py-2.5 text-text-muted italic">
              {interimText}...
            </p>
          </div>
        )}
      </div>

      {!autoScroll && lines.length > 0 && (
        <BigButton variant="secondary" onClick={scrollToLatest}>
          Ke teks terbaru
        </BigButton>
      )}

      {lines.length > 0 && (
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={handleCopyTranscript}
            className="min-h-[48px] rounded-xl border-2 border-text-muted bg-surface px-3 py-2 font-bold text-text cursor-pointer"
          >
            Salin
          </button>
          <button
            type="button"
            onClick={handleDownloadTranscript}
            className="min-h-[48px] rounded-xl border-2 border-text-muted bg-surface px-3 py-2 font-bold text-text cursor-pointer"
          >
            Unduh .txt
          </button>
        </div>
      )}

      <Link
        href="/tunarungu/pembicara"
        className="inline-flex min-h-[52px] w-full items-center justify-center rounded-xl border-2 border-text-muted bg-surface px-4 py-2 text-lg font-bold text-text"
      >
        Daftar Pembicara
      </Link>
    </PageShell>
  );
}

export default function TunarunguPage() {
  const { loading, profile, settings } = useRequireSession();

  if (loading || !profile) {
    return (
      <PageShell title="Mode Tunarungu">
        <p role="status">Memuat...</p>
      </PageShell>
    );
  }

  return <TunarunguContent key={profile.id} profile={profile} initialSettings={settings} />;
}
