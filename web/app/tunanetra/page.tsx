"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { BigButton } from "@/components/BigButton";
import { CameraView } from "@/components/CameraView";
import { PageShell } from "@/components/PageShell";
import { ServerStatus } from "@/components/ServerStatus";
import { useAiSocket } from "@/hooks/useAiSocket";
import { useCamera } from "@/hooks/useCamera";
import { useMotion } from "@/hooks/useMotion";
import { useRequireSession, type Profile, type UserSettings } from "@/hooks/useRequireSession";
import { useSpeech } from "@/hooks/useSpeech";
import { DANGER_PATTERN, useVibrate } from "@/hooks/useVibrate";
import { useVoiceCommand } from "@/hooks/useVoiceCommand";
import { useWarmup } from "@/hooks/useWarmup";
import type { DetectedItem, ServerMessage } from "@/lib/protocol";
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
  const [powerSaver, setPowerSaver] = useState(false);
  const [targetLabel, setTargetLabel] = useState("");
  const [lastLogId, setLastLogId] = useState<string | null>(null);
  const [detectedItems, setDetectedItems] = useState<DetectedItem[]>([]);
  const [flagNotice, setFlagNotice] = useState<string | null>(null);
  const [lastSentence, setLastSentence] = useState("Tekan Mulai untuk mengenali objek sekitar.");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const motionState = useMotion(running);

  // TN-14: otomatis aktif bila Battery Status API tersedia dan baterai < 20%
  useEffect(() => {
    const nav = navigator as unknown as { getBattery?: () => Promise<{ level: number }> };
    if (typeof nav.getBattery !== "function") return;
    nav.getBattery().then((b) => {
      if (b.level < 0.2) setPowerSaver(true);
    }).catch(() => {});
  }, []);

  const { speak, stop: stopSpeech } = useSpeech(rate, volume);
  const { vibrate } = useVibrate(initialSettings ? Boolean(initialSettings.vibration_enabled) : true);

  const handleServerMessage = useCallback(
    (msg: ServerMessage) => {
      if (msg.type === "detections") {
        setDetectedItems(msg.items);
        if (msg.speak && msg.sentence) {
          const hasDanger = msg.items.some((i) => i.danger);
          setLastSentence(msg.sentence);
          setLastLogId(msg.log_id ?? null);
          setFlagNotice(null);
          if (hasDanger) vibrate(DANGER_PATTERN);
          speak(msg.sentence, { interrupt: hasDanger });
        }
      } else if (msg.type === "info") {
        setLastSentence(msg.text);
        if (msg.speak) speak(msg.text);
      } else if (msg.type === "notice" || msg.type === "busy" || msg.type === "error") {
        setLastSentence(msg.message);
        speak(msg.message);
        if (msg.type === "busy") {
          setRunning(false);
        }
      }
    },
    [speak, vibrate]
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

  const camFps = powerSaver ? 2 : 4;
  const camWidth = powerSaver ? 320 : 416;
  const camQuality = powerSaver ? 0.5 : 0.55;

  const { videoRef, active: cameraActive, error: cameraError, startCamera, stopCamera } = useCamera({
    fps: camFps,
    frameWidth: camWidth,
    jpegQuality: camQuality,
    onFrame: (seq, w, h, data) => {
      send({ type: "frame", seq, w, h, data });
    },
  });

  async function handleFlagWrong() {
    if (!lastLogId) return;
    const { error } = await supabase
      .from("detection_logs")
      .update({ flagged_wrong: true })
      .eq("id", lastLogId);
    const msg = error ? "Gagal menandai deteksi." : "Deteksi ditandai salah. Terima kasih.";
    setFlagNotice(msg);
    speak(msg);
  }

  function handleEmergency() {
    const rawContact = (profile.emergency_contact ?? "").trim();
    const phone = rawContact.includes("|") ? rawContact.split("|")[1].trim() : rawContact;
    if (!phone) {
      const msg = "Isi kontak darurat di halaman Profil terlebih dulu.";
      setErrorMsg(msg);
      speak(msg);
      return;
    }
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      const msg = "Peramban tidak mendukung lokasi.";
      setErrorMsg(msg);
      speak(msg);
      return;
    }
    speak("Mengambil lokasi darurat.");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        const text = `Saya butuh bantuan. Lokasi saya: https://maps.google.com/?q=${latitude},${longitude}`;
        const smsUrl = `sms:${encodeURIComponent(phone)}?body=${encodeURIComponent(text)}`;
        speak("Lokasi siap, aplikasi pesan dibuka.");
        window.location.href = smsUrl;
      },
      () => {
        const msg = "Gagal mendapatkan lokasi. Pastikan izin lokasi aktif.";
        setErrorMsg(msg);
        speak(msg);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }

  async function handleStart() {
    if (running) return;
    setErrorMsg(null);
    // Suara pertama wajib dipicu gestur pengguna (syarat iOS, PRD 19.4)
    speak("Mulai mendeteksi.");
    const ok = await startCamera();
    if (!ok) {
      speak("Izin kamera ditolak atau kamera tidak tersedia.");
      return;
    }

    supabase.from("profiles").update({ last_mode: "tunanetra" }).eq("id", profile.id).then();
    connect({
      confidence_threshold: 0.4,
      fps: camFps,
      target_label: targetLabel.trim() || null,
    });
    setRunning(true);
  }

  function handleStop() {
    if (!running) return;
    disconnect();
    stopCamera();
    stopSpeech();
    setRunning(false);
    setDetectedItems([]);
    setLastSentence("Deteksi dihentikan.");
    speak("Deteksi dihentikan.");
  }

  function handleToggle() {
    if (running) handleStop();
    else void handleStart();
  }

  const { supported: voiceCmdSupported } = useVoiceCommand({
    enabled: true,
    onStartCommand: () => void handleStart(),
    onStopCommand: handleStop,
  });

  function updateQuickAudio(nextRate: number, nextVolume: number) {
    const r = Math.min(2.0, Math.max(0.5, Number(nextRate.toFixed(1))));
    const v = Math.min(1.0, Math.max(0.0, Number(nextVolume.toFixed(1))));
    setRate(r);
    setVolume(v);
    supabase.from("settings").update({ tts_rate: r, tts_volume: v }).eq("user_id", profile.id).then();
  }

  if (running) {
    return (
      <div className="relative z-10 flex min-h-[calc(100dvh-2rem)] flex-col justify-between">
        <CameraView videoRef={videoRef} active={cameraActive} fullScreen items={detectedItems} />

        <header className="relative z-10 flex items-center justify-between gap-3 rounded-2xl bg-bg/55 px-4 py-2 backdrop-blur-md">
          <h1 className="text-lg font-extrabold text-text">Mode Tunanetra</h1>
          <span className="text-xs font-bold text-text-muted">
            {motionState === "bergerak" ? "Bergerak" : "Diam"} · {socketStatus}
          </span>
        </header>

        <div className="relative z-10 mt-auto flex flex-col gap-3 pb-2">
          <section
            aria-live="polite"
            className="rounded-2xl border-2 border-primary bg-bg/60 p-4 text-center text-lg font-bold text-text shadow-lg backdrop-blur-md"
          >
            {lastSentence}
          </section>

          {(cameraError || errorMsg) && (
            <p role="alert" className="rounded-xl border-2 border-danger bg-bg/75 p-3 text-center font-bold text-danger backdrop-blur-md">
              {cameraError || errorMsg}
            </p>
          )}

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => send({ type: "command", name: "ocr" })}
              className="min-h-[48px] rounded-xl border border-text-muted/60 bg-bg/60 px-2 py-2 text-xs font-bold text-text backdrop-blur-md cursor-pointer"
            >
              Baca teks
            </button>
            <button
              type="button"
              onClick={() => send({ type: "command", name: "summary" })}
              className="min-h-[48px] rounded-xl border border-text-muted/60 bg-bg/60 px-2 py-2 text-xs font-bold text-text backdrop-blur-md cursor-pointer"
            >
              Ringkas
            </button>
            <button
              type="button"
              disabled={!lastLogId}
              onClick={handleFlagWrong}
              className="min-h-[48px] rounded-xl border border-danger/80 bg-bg/60 px-2 py-2 text-xs font-bold text-danger backdrop-blur-md disabled:opacity-50 cursor-pointer"
            >
              Tandai salah
            </button>
          </div>

          <BigButton size="large" variant="danger" onClick={handleToggle}>
            Berhenti
          </BigButton>
        </div>
      </div>
    );
  }

  return (
    <div className="relative z-10 flex min-h-[calc(100dvh-2rem)] flex-col justify-between gap-4">
      <CameraView videoRef={videoRef} active={cameraActive} fullScreen />

      <div className="relative z-10 flex flex-col gap-3 rounded-2xl bg-bg/80 p-3 backdrop-blur-sm">
        <PageShell title="Mode Tunanetra">
          <ServerStatus status={healthStatus} onRetry={retryHealth} />

          <section
            aria-live="polite"
            className="min-h-[72px] rounded-xl border-2 border-primary bg-surface/95 p-4 text-lg font-bold text-text shadow-md"
          >
            {lastSentence}
          </section>

          {(cameraError || errorMsg) && (
            <p role="alert" className="rounded-xl border-2 border-danger bg-surface/95 p-3 font-bold text-danger">
              {cameraError || errorMsg}
            </p>
          )}
        </PageShell>
      </div>

      <div className="relative z-10 flex flex-col gap-3 rounded-2xl bg-bg/85 p-3 backdrop-blur-sm">
        <BigButton size="large" onClick={handleToggle}>
          {running ? "Berhenti" : "Mulai"}
        </BigButton>

        <p className="text-center text-xs text-text-muted">
          Status koneksi AI: {socketStatus}
          {voiceCmdSupported ? ' · Ucapkan "mulai" atau "berhenti"' : ""}
        </p>

        <section aria-label="Pengaturan cepat suara" className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex items-center justify-between gap-2 rounded-xl bg-surface/90 p-3">
            <span className="text-sm font-bold">Kecepatan: {rate.toFixed(1)}</span>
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
          <div className="flex items-center justify-between gap-2 rounded-xl bg-surface/90 p-3">
            <span className="text-sm font-bold">Volume: {volume.toFixed(1)}</span>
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

        <details className="rounded-xl bg-surface/90 p-3">
          <summary className="min-h-[48px] flex cursor-pointer items-center font-bold text-text">
            Alat bantu lanjutan (Cari objek, OCR, Hemat baterai, Tandai)
          </summary>
          <div className="mt-3 flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <label htmlFor="target-label" className="text-xs font-bold text-text-muted">
                Cari objek tertentu (contoh: bottle, chair, cell phone)
              </label>
              <input
                id="target-label"
                type="text"
                value={targetLabel}
                onChange={(e) => setTargetLabel(e.target.value)}
                placeholder="Kosongkan untuk semua objek"
                className="min-h-[48px] rounded-lg border-2 border-text-muted bg-bg px-3 py-2 text-base text-text"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={!running}
                onClick={() => send({ type: "command", name: "ocr" })}
                className="min-h-[48px] rounded-lg border-2 border-text-muted bg-bg px-3 py-2 font-bold text-text disabled:opacity-50 cursor-pointer"
              >
                Baca teks
              </button>
              <button
                type="button"
                disabled={!running}
                onClick={() => send({ type: "command", name: "summary" })}
                className="min-h-[48px] rounded-lg border-2 border-text-muted bg-bg px-3 py-2 font-bold text-text disabled:opacity-50 cursor-pointer"
              >
                Ringkas sekitar
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                aria-pressed={powerSaver}
                onClick={() => setPowerSaver((p) => !p)}
                className={`min-h-[48px] rounded-lg border-2 px-3 py-2 font-bold cursor-pointer ${
                  powerSaver ? "border-primary bg-primary text-primary-text" : "border-text-muted bg-bg text-text"
                }`}
              >
                {powerSaver ? "Hemat baterai: ON" : "Hemat baterai: OFF"}
              </button>
              <button
                type="button"
                disabled={!lastLogId}
                onClick={handleFlagWrong}
                className="min-h-[48px] rounded-lg border-2 border-danger bg-bg px-3 py-2 font-bold text-danger disabled:opacity-50 cursor-pointer"
              >
                Tandai salah
              </button>
            </div>
            {flagNotice && (
              <p role="status" className="text-sm font-bold text-success">
                {flagNotice}
              </p>
            )}
          </div>
        </details>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <BigButton size="normal" variant="danger" onClick={handleEmergency}>
            Darurat (Kirim Lokasi)
          </BigButton>
          <Link
            href="/tunanetra/transkrip"
            className="inline-flex min-h-[52px] w-full items-center justify-center rounded-xl border-2 border-text-muted bg-surface px-4 py-2 text-base font-bold text-text"
          >
            Riwayat Transkrip
          </Link>
        </div>
      </div>
    </div>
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
