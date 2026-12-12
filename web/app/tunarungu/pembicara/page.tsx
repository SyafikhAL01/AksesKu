"use client";

import { useEffect, useRef, useState } from "react";
import { BigButton } from "@/components/BigButton";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { PageShell } from "@/components/PageShell";
import { useRequireSession } from "@/hooks/useRequireSession";
import { loadAiConfig } from "@/lib/config";
import { supabase } from "@/lib/supabase";

interface SpeakerRow {
  id: string;
  name: string;
  created_at: string;
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  const step = 0x8000;
  for (let i = 0; i < bytes.length; i += step) {
    binary += String.fromCharCode(...bytes.subarray(i, i + step));
  }
  return btoa(binary);
}

export default function PembicaraPage() {
  const { loading, profile } = useRequireSession();
  const [speakers, setSpeakers] = useState<SpeakerRow[]>([]);
  const [name, setName] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [recording, setRecording] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<SpeakerRow | null>(null);

  const chunksRef = useRef<Int16Array[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!profile) return;
    let active = true;
    async function load() {
      const { data } = await supabase
        .from("speakers")
        .select("id, name, created_at")
        .order("created_at", { ascending: false });
      if (active) setSpeakers((data ?? []) as SpeakerRow[]);
    }
    load();
    return () => {
      active = false;
    };
  }, [profile]);

  function cleanupAudio() {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (ctxRef.current) {
      ctxRef.current.close().catch(() => {});
      ctxRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  }

  async function startRecording() {
    setStatusMsg("");
    if (!name.trim()) {
      setStatusMsg("Isi nama pembicara terlebih dulu.");
      return;
    }
    if (!agreed) {
      setStatusMsg("Persetujuan pembicara wajib dicentang sebelum merekam.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true },
        video: false,
      });
      streamRef.current = stream;
      const ctx = new AudioContext();
      ctxRef.current = ctx;
      await ctx.audioWorklet.addModule("/worklets/pcm-processor.js");

      const source = ctx.createMediaStreamSource(stream);
      const worklet = new AudioWorkletNode(ctx, "pcm-processor", {
        processorOptions: { targetRate: 16000, chunkSeconds: 1 },
      });
      chunksRef.current = [];
      worklet.port.onmessage = (ev) => {
        if (ev.data instanceof ArrayBuffer) {
          chunksRef.current.push(new Int16Array(ev.data));
        }
      };
      source.connect(worklet);

      setElapsedSec(0);
      setRecording(true);
      timerRef.current = setInterval(() => {
        setElapsedSec((prev) => prev + 1);
      }, 1000);
    } catch {
      cleanupAudio();
      setStatusMsg("Izin mikrofon ditolak atau mikrofon tidak tersedia.");
    }
  }

  async function stopAndEnroll() {
    cleanupAudio();
    setRecording(false);
    const totalSamples = chunksRef.current.reduce((acc, c) => acc + c.length, 0);
    const durationS = totalSamples / 16000;
    if (durationS < 10 || durationS > 30) {
      setStatusMsg(`Durasi rekaman ${durationS.toFixed(1)} detik. Harus 10 sampai 30 detik.`);
      chunksRef.current = [];
      return;
    }

    const merged = new Int16Array(totalSamples);
    let offset = 0;
    for (const c of chunksRef.current) {
      merged.set(c, offset);
      offset += c.length;
    }
    chunksRef.current = [];

    setSubmitting(true);
    try {
      const [{ httpUrl }, { data: sessionData }] = await Promise.all([
        loadAiConfig(),
        supabase.auth.getSession(),
      ]);
      const token = sessionData.session?.access_token;
      if (!token) throw new Error("Sesi tidak valid");

      const res = await fetch(`${httpUrl.replace(/\/$/, "")}/api/speakers/enroll`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: name.trim(),
          consent_at: new Date().toISOString(),
          sample_rate: 16000,
          audio: arrayBufferToBase64(merged.buffer),
        }),
      });
      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(errBody.detail || "Pendaftaran pembicara gagal.");
      }
      const created = (await res.json()) as { id: string; name: string };
      setSpeakers((prev) => [
        { id: created.id, name: created.name, created_at: new Date().toISOString() },
        ...prev,
      ]);
      setName("");
      setAgreed(false);
      setElapsedSec(0);
      setStatusMsg(`Pembicara ${created.name} berhasil didaftarkan. Rekaman tidak disimpan.`);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : "Gagal mendaftarkan pembicara.");
    } finally {
      setSubmitting(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    const id = deleteTarget.id;
    const { error } = await supabase.from("speakers").delete().eq("id", id);
    setDeleteTarget(null);
    if (!error) {
      setSpeakers((prev) => prev.filter((s) => s.id !== id));
      setStatusMsg("Pembicara dihapus.");
    }
  }

  if (loading || !profile) {
    return (
      <PageShell title="Daftar Pembicara">
        <p role="status">Memuat...</p>
      </PageShell>
    );
  }

  return (
    <PageShell title="Daftar Pembicara" liveMessage={statusMsg}>
      <section className="flex flex-col gap-4 rounded-xl bg-surface p-4">
        <h2 className="text-lg font-extrabold text-text">Tambah pembicara</h2>
        <div className="flex flex-col gap-2">
          <label htmlFor="speaker-name" className="font-bold text-text">
            Nama pembicara
          </label>
          <input
            id="speaker-name"
            type="text"
            maxLength={50}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Misalnya: Pak Bambang"
            className="min-h-[48px] rounded-xl border-2 border-text-muted bg-bg px-4 py-2 text-lg text-text"
          />
        </div>

        <label className="flex min-h-[48px] cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
            className="mt-1 h-5 w-5 shrink-0"
          />
          <span className="text-sm text-text">
            Saya menyetujui suara saya diolah menjadi ciri suara untuk mengenali nama saya.
            Rekaman tidak disimpan.
          </span>
        </label>

        <div className="rounded-xl border border-primary/60 bg-bg p-3 text-sm text-text">
          <p className="font-bold text-primary">Petunjuk bacaan (bacakan selama 10–30 detik):</p>
          <p className="mt-1 leading-relaxed text-text-muted">
            &ldquo;Halo, nama saya {name.trim() || "..."}. Saya menyetujui suara saya digunakan untuk
            mengenali siapa yang berbicara di AksesKu. Hari ini kita sedang mengikuti perkuliahan dan
            diskusi kelompok di kampus dengan suasana yang nyaman dan saling menghargai.&rdquo;
          </p>
        </div>

        <p role="status" className="text-center font-mono text-xl font-bold text-primary">
          00:{String(elapsedSec).padStart(2, "0")} {recording ? "(Merekam...)" : "(10-30 detik)"}
        </p>

        {!recording ? (
          <BigButton size="large" disabled={submitting} onClick={startRecording}>
            {submitting ? "Menyimpan..." : "Rekam sampel 10-30 detik"}
          </BigButton>
        ) : (
          <BigButton size="large" variant="danger" onClick={stopAndEnroll}>
            Selesai & Simpan
          </BigButton>
        )}

        {statusMsg && (
          <p role="status" className="rounded-lg border border-text-muted bg-bg p-3 text-sm font-bold text-text">
            {statusMsg}
          </p>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-extrabold text-text">Pembicara terdaftar</h2>
        {speakers.length === 0 ? (
          <p className="rounded-xl bg-surface p-4 text-text-muted">Belum ada pembicara.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {speakers.map((s) => (
              <li
                key={s.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-text-muted/30 bg-surface p-4"
              >
                <span className="font-bold text-text">{s.name}</span>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(s)}
                  className="min-h-[48px] rounded-lg border-2 border-danger px-4 py-2 font-bold text-danger cursor-pointer"
                >
                  Hapus
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Hapus pembicara?"
        message={`Voiceprint ${deleteTarget?.name ?? ""} akan dihapus permanen.`}
        confirmLabel="Hapus"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </PageShell>
  );
}
