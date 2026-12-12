"use client";

import { useCallback, useState } from "react";
import { BigButton } from "@/components/BigButton";
import { PageShell } from "@/components/PageShell";
import { ServerStatus } from "@/components/ServerStatus";
import { TranscriptLine } from "@/components/TranscriptLine";
import { useAiSocket } from "@/hooks/useAiSocket";
import { useMicrophone } from "@/hooks/useMicrophone";
import { useRequireSession, type Profile, type UserSettings } from "@/hooks/useRequireSession";
import { useWarmup } from "@/hooks/useWarmup";
import type { ServerMessage } from "@/lib/protocol";
import { supabase } from "@/lib/supabase";

interface LineItem {
  id: string;
  speakerLabel: string;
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
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const handleServerMessage = useCallback((msg: ServerMessage) => {
    if (msg.type === "transcript") {
      setLines((prev) => [
        ...prev,
        {
          id: `${msg.seq}-${msg.start_ms}`,
          speakerLabel: msg.speaker_label,
          text: msg.text,
          timeLabel: formatOffsetMs(msg.start_ms),
          userCalled: msg.user_called,
        },
      ]);
    } else if (msg.type === "busy" || msg.type === "error" || msg.type === "notice") {
      setStatusMsg(msg.message);
      if (msg.type === "busy") setRunning(false);
    }
  }, []);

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
    chunkSeconds: 3,
    onAudioChunk: (seq, data) => {
      send({ type: "audio", seq, sample_rate: 16000, data });
    },
  });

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
    connect({ chunk_seconds: 3, sample_rate: 16000 });
    setRunning(true);
  }

  function updateFontScale(next: number) {
    const clamped = Math.min(2.0, Math.max(1.0, Number(next.toFixed(2))));
    setFontScale(clamped);
    supabase.from("settings").update({ font_scale: clamped }).eq("user_id", profile.id).then();
  }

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

      {(micError || statusMsg) && (
        <p role="alert" className="rounded-xl border-2 border-danger bg-surface p-3 font-bold text-danger">
          {micError || statusMsg}
        </p>
      )}

      <p className="text-sm text-text-muted">Status koneksi AI: {socketStatus}</p>

      <section
        role="log"
        aria-live="polite"
        aria-label="Hasil transkrip langsung"
        className="flex flex-col gap-3"
        style={{ fontSize: `${Math.round(18 * fontScale)}px` }}
      >
        {lines.length === 0 ? (
          <p className="rounded-xl bg-surface p-4 text-base text-text-muted">
            Belum ada ucapan. Tekan Mulai untuk memulai transkripsi.
          </p>
        ) : (
          lines.map((line) => (
            <TranscriptLine
              key={line.id}
              speakerLabel={line.speakerLabel}
              speakerIndex={0}
              text={line.text}
              timeLabel={line.timeLabel}
              userCalled={line.userCalled}
            />
          ))
        )}
      </section>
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
