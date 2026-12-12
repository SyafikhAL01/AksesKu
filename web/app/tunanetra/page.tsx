"use client";

import { useCallback, useState } from "react";
import { BigButton } from "@/components/BigButton";
import { CameraView } from "@/components/CameraView";
import { PageShell } from "@/components/PageShell";
import { ServerStatus } from "@/components/ServerStatus";
import { useAiSocket } from "@/hooks/useAiSocket";
import { useCamera } from "@/hooks/useCamera";
import { useRequireSession, type Profile, type UserSettings } from "@/hooks/useRequireSession";
import { useSpeech } from "@/hooks/useSpeech";
import { useWarmup } from "@/hooks/useWarmup";
import type { ServerMessage } from "@/lib/protocol";
import { supabase } from "@/lib/supabase";

function TunanetraContent({
  profile,
  initialSettings,
}: {
  profile: Profile;
  initialSettings: UserSettings | null;
}) {
  const { status: healthStatus, retry: retryHealth } = useWarmup(false);

  const [rate, setRate] = useState(initialSettings ? Number(initialSettings.tts_rate) : 1.0);
  const [volume, setVolume] = useState(initialSettings ? Number(initialSettings.tts_volume) : 1.0);
  const [running, setRunning] = useState(false);
  const [lastSentence, setLastSentence] = useState("Tekan Mulai untuk mengenali objek sekitar.");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const { speak, stop: stopSpeech } = useSpeech(rate, volume);

  const handleServerMessage = useCallback(
    (msg: ServerMessage) => {
      if (msg.type === "detections") {
        setLastSentence(msg.sentence);
        if (msg.speak) {
          speak(msg.sentence, { interrupt: msg.items.some((i) => i.danger) });
        }
      } else if (msg.type === "notice" || msg.type === "busy" || msg.type === "error") {
        setLastSentence(msg.message);
        speak(msg.message);
        if (msg.type === "busy") {
          setRunning(false);
        }
      }
    },
    [speak]
  );

  const { status: socketStatus, connect, send, disconnect } = useAiSocket({
    mode: "tunanetra",
    onMessage: handleServerMessage,
    onStatusChange: (next) => {
      if (next === "reconnecting") {
        speak("Koneksi terputus, mencoba menyambung lagi.");
      } else if (next === "unavailable") {
        setErrorMsg("Server tidak tersedia.");
        speak("Server tidak tersedia.");
        setRunning(false);
      }
    },
  });

  const { videoRef, active: cameraActive, error: cameraError, startCamera, stopCamera } = useCamera({
    fps: 3,
    frameWidth: 480,
    jpegQuality: 0.6,
    onFrame: (seq, w, h, data) => {
      send({ type: "frame", seq, w, h, data });
    },
  });

  async function handleToggle() {
    if (running) {
      disconnect();
      stopCamera();
      stopSpeech();
      setRunning(false);
      setLastSentence("Deteksi dihentikan.");
      speak("Deteksi dihentikan.");
      return;
    }

    setErrorMsg(null);
    // Suara pertama wajib dipicu gestur pengguna (syarat iOS, PRD 19.4)
    speak("Mulai mendeteksi.");
    const ok = await startCamera();
    if (!ok) {
      speak("Izin kamera ditolak atau kamera tidak tersedia.");
      return;
    }

    supabase.from("profiles").update({ last_mode: "tunanetra" }).eq("id", profile.id).then();
    connect({ confidence_threshold: 0.5, fps: 3 });
    setRunning(true);
  }

  function updateQuickAudio(nextRate: number, nextVolume: number) {
    const r = Math.min(2.0, Math.max(0.5, Number(nextRate.toFixed(1))));
    const v = Math.min(1.0, Math.max(0.0, Number(nextVolume.toFixed(1))));
    setRate(r);
    setVolume(v);
    supabase.from("settings").update({ tts_rate: r, tts_volume: v }).eq("user_id", profile.id).then();
  }

  return (
    <PageShell title="Mode Tunanetra">
      <ServerStatus status={healthStatus} onRetry={retryHealth} />

      <BigButton size="large" onClick={handleToggle}>
        {running ? "Berhenti" : "Mulai"}
      </BigButton>

      <section
        aria-live="polite"
        className="min-h-[84px] rounded-xl border-2 border-primary bg-surface p-4 text-lg font-bold text-text"
      >
        {lastSentence}
      </section>

      {(cameraError || errorMsg) && (
        <p role="alert" className="rounded-xl border-2 border-danger bg-surface p-3 font-bold text-danger">
          {cameraError || errorMsg}
        </p>
      )}

      <p className="text-sm text-text-muted">Status koneksi AI: {socketStatus}</p>

      <section aria-label="Pengaturan cepat suara" className="flex flex-col gap-3 rounded-xl bg-surface p-4">
        <div className="flex items-center justify-between gap-3">
          <span className="font-bold">Kecepatan: {rate.toFixed(1)}</span>
          <div className="flex gap-2">
            <button
              type="button"
              aria-label="Kurangi kecepatan suara"
              onClick={() => updateQuickAudio(rate - 0.1, volume)}
              className="min-h-[48px] min-w-[48px] rounded-lg border-2 border-text-muted font-bold cursor-pointer"
            >
              -
            </button>
            <button
              type="button"
              aria-label="Tambah kecepatan suara"
              onClick={() => updateQuickAudio(rate + 0.1, volume)}
              className="min-h-[48px] min-w-[48px] rounded-lg border-2 border-text-muted font-bold cursor-pointer"
            >
              +
            </button>
          </div>
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className="font-bold">Volume: {volume.toFixed(1)}</span>
          <div className="flex gap-2">
            <button
              type="button"
              aria-label="Kurangi volume suara"
              onClick={() => updateQuickAudio(rate, volume - 0.1)}
              className="min-h-[48px] min-w-[48px] rounded-lg border-2 border-text-muted font-bold cursor-pointer"
            >
              -
            </button>
            <button
              type="button"
              aria-label="Tambah volume suara"
              onClick={() => updateQuickAudio(rate, volume + 0.1)}
              className="min-h-[48px] min-w-[48px] rounded-lg border-2 border-text-muted font-bold cursor-pointer"
            >
              +
            </button>
          </div>
        </div>
      </section>

      <CameraView videoRef={videoRef} active={cameraActive} />
    </PageShell>
  );
}

export default function TunanetraPage() {
  const { loading, profile, settings } = useRequireSession();

  if (loading || !profile) {
    return (
      <PageShell title="Mode Tunanetra">
        <p role="status">Memuat...</p>
      </PageShell>
    );
  }

  return <TunanetraContent key={profile.id} profile={profile} initialSettings={settings} />;
}
