"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { BigButton } from "@/components/BigButton";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { PageShell } from "@/components/PageShell";
import { useRequireSession, type Profile, type UserSettings } from "@/hooks/useRequireSession";
import { loadAiConfig } from "@/lib/config";
import { supabase } from "@/lib/supabase";
import { speak } from "@/lib/tts";

const subscribeNoop = () => () => {};

function PengaturanContent({
  profile,
  initialSettings,
}: {
  profile: Profile;
  initialSettings: UserSettings | null;
}) {
  const router = useRouter();
  const vibrateSupported = useSyncExternalStore(
    subscribeNoop,
    () => typeof navigator !== "undefined" && typeof navigator.vibrate === "function",
    () => true
  );

  const [ttsRate, setTtsRate] = useState(initialSettings ? Number(initialSettings.tts_rate) : 1.0);
  const [ttsVolume, setTtsVolume] = useState(initialSettings ? Number(initialSettings.tts_volume) : 1.0);
  const [vibration, setVibration] = useState(initialSettings ? Boolean(initialSettings.vibration_enabled) : true);
  const [fontScale, setFontScale] = useState(initialSettings ? Number(initialSettings.font_scale) : 1.25);
  const [saveNotice, setSaveNotice] = useState("");
  const [confirmStep, setConfirmStep] = useState<0 | 1 | 2>(0);
  const [deleting, setDeleting] = useState(false);
  const [recoveryCode, setRecoveryCode] = useState<string | null>(null);
  const [claimInput, setClaimInput] = useState("");
  const [recoveryMsg, setRecoveryMsg] = useState("");

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  function scheduleSave(next: {
    tts_rate: number;
    tts_volume: number;
    vibration_enabled: boolean;
    font_scale: number;
  }) {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    setSaveNotice("Menyimpan...");
    debounceRef.current = setTimeout(async () => {
      const { error } = await supabase
        .from("settings")
        .update(next)
        .eq("user_id", profile.id);
      setSaveNotice(error ? "Gagal menyimpan pengaturan." : "Tersimpan");
    }, 500);
  }

  function updateValues(patch: Partial<{ ttsRate: number; ttsVolume: number; vibration: boolean; fontScale: number }>) {
    const r = patch.ttsRate ?? ttsRate;
    const v = patch.ttsVolume ?? ttsVolume;
    const vib = patch.vibration ?? vibration;
    const fs = patch.fontScale ?? fontScale;
    setTtsRate(r);
    setTtsVolume(v);
    setVibration(vib);
    setFontScale(fs);
    scheduleSave({ tts_rate: r, tts_volume: v, vibration_enabled: vib, font_scale: fs });
  }

  async function handleDeleteAll() {
    if (confirmStep === 1) {
      setConfirmStep(2);
      return;
    }
    setDeleting(true);
    await supabase.from("profiles").delete().eq("id", profile.id);
    await supabase.auth.signOut();
    setDeleting(false);
    setConfirmStep(0);
    speak("Seluruh data telah dihapus.");
    router.replace("/daftar");
  }

  async function handleCreateRecovery() {
    setRecoveryMsg("");
    try {
      const [{ httpUrl }, { data: sessionData }] = await Promise.all([
        loadAiConfig(),
        supabase.auth.getSession(),
      ]);
      const token = sessionData.session?.access_token;
      if (!token) throw new Error("Sesi tidak valid");
      const res = await fetch(`${httpUrl.replace(/\/$/, "")}/api/recovery/create`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.detail || "Gagal membuat kode pemulihan.");
      setRecoveryCode(body.code);
      setRecoveryMsg("Kode pemulihan dibuat. Simpan sekarang, hanya tampil sekali.");
      speak(`Kode pemulihan Anda: ${String(body.code).split("-").join(" ")}`);
    } catch (err) {
      setRecoveryMsg(err instanceof Error ? err.message : "Gagal membuat kode pemulihan.");
    }
  }

  async function handleClaimRecovery() {
    setRecoveryMsg("");
    try {
      const [{ httpUrl }, { data: sessionData }] = await Promise.all([
        loadAiConfig(),
        supabase.auth.getSession(),
      ]);
      const token = sessionData.session?.access_token;
      if (!token) throw new Error("Sesi tidak valid");
      const res = await fetch(`${httpUrl.replace(/\/$/, "")}/api/recovery/claim`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ code: claimInput }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.detail || "Gagal memulihkan akun.");
      setRecoveryMsg("Akun dipulihkan. Muat ulang halaman untuk melihat data Anda.");
      speak("Akun dipulihkan.");
    } catch (err) {
      setRecoveryMsg(err instanceof Error ? err.message : "Gagal memulihkan akun.");
    }
  }

  return (
    <PageShell title="Pengaturan" liveMessage={saveNotice}>
      <section className="flex flex-col gap-5 rounded-xl bg-surface p-4">
        <div className="flex items-center justify-between gap-3">
          <span className="font-bold">Kecepatan suara: {ttsRate.toFixed(1)}</span>
          <div className="flex gap-2">
            <button
              type="button"
              aria-label="Kurangi kecepatan suara"
              onClick={() => updateValues({ ttsRate: Math.max(0.5, Number((ttsRate - 0.1).toFixed(1))) })}
              className="min-h-[48px] min-w-[48px] rounded-lg border-2 border-text-muted font-bold cursor-pointer"
            >
              -
            </button>
            <button
              type="button"
              aria-label="Tambah kecepatan suara"
              onClick={() => updateValues({ ttsRate: Math.min(2.0, Number((ttsRate + 0.1).toFixed(1))) })}
              className="min-h-[48px] min-w-[48px] rounded-lg border-2 border-text-muted font-bold cursor-pointer"
            >
              +
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="font-bold">Volume suara: {ttsVolume.toFixed(1)}</span>
          <div className="flex gap-2">
            <button
              type="button"
              aria-label="Kurangi volume suara"
              onClick={() => updateValues({ ttsVolume: Math.max(0.0, Number((ttsVolume - 0.1).toFixed(1))) })}
              className="min-h-[48px] min-w-[48px] rounded-lg border-2 border-text-muted font-bold cursor-pointer"
            >
              -
            </button>
            <button
              type="button"
              aria-label="Tambah volume suara"
              onClick={() => updateValues({ ttsVolume: Math.min(1.0, Number((ttsVolume + 0.1).toFixed(1))) })}
              className="min-h-[48px] min-w-[48px] rounded-lg border-2 border-text-muted font-bold cursor-pointer"
            >
              +
            </button>
          </div>
        </div>

        <BigButton
          variant="secondary"
          onClick={() =>
            speak("Ini adalah uji suara AksesKu.", { rate: ttsRate, volume: ttsVolume, interrupt: true })
          }
        >
          Uji suara
        </BigButton>

        <label className="flex min-h-[48px] cursor-pointer items-center justify-between gap-3 border-t border-text-muted/30 pt-4">
          <span className="font-bold">
            Getaran {!vibrateSupported && "(tidak didukung peramban ini)"}
          </span>
          <input
            type="checkbox"
            checked={vibrateSupported ? vibration : false}
            disabled={!vibrateSupported}
            onChange={(e) => updateValues({ vibration: e.target.checked })}
            className="h-6 w-6"
          />
        </label>

        <div className="flex items-center justify-between gap-3 border-t border-text-muted/30 pt-4">
          <span className="font-bold">Ukuran huruf: {fontScale.toFixed(2)}x</span>
          <div className="flex gap-2">
            <button
              type="button"
              aria-label="Perkecil ukuran huruf"
              onClick={() => updateValues({ fontScale: Math.max(1.0, Number((fontScale - 0.15).toFixed(2))) })}
              className="min-h-[48px] min-w-[48px] rounded-lg border-2 border-text-muted font-bold cursor-pointer"
            >
              -
            </button>
            <button
              type="button"
              aria-label="Perbesar ukuran huruf"
              onClick={() => updateValues({ fontScale: Math.min(2.0, Number((fontScale + 0.15).toFixed(2))) })}
              className="min-h-[48px] min-w-[48px] rounded-lg border-2 border-text-muted font-bold cursor-pointer"
            >
              +
            </button>
          </div>
        </div>

        <p aria-live="polite" className="min-h-[24px] text-sm font-bold text-success">
          {saveNotice}
        </p>
      </section>

      <section aria-label="Pemulihan akun" className="flex flex-col gap-3 rounded-xl bg-surface p-4">
        <h2 className="text-lg font-extrabold text-text">Pemulihan akun (ganti ponsel)</h2>
        <BigButton variant="secondary" onClick={handleCreateRecovery}>
          Buat kode pemulihan
        </BigButton>
        {recoveryCode && (
          <div className="rounded-lg border-2 border-primary bg-bg p-3 text-center">
            <p className="font-mono text-xl font-extrabold text-primary">{recoveryCode}</p>
            <button
              type="button"
              onClick={() => navigator.clipboard?.writeText(recoveryCode)}
              className="mt-2 min-h-[48px] w-full rounded-lg border border-text-muted font-bold text-text cursor-pointer"
            >
              Salin kode
            </button>
          </div>
        )}
        <div className="flex flex-col gap-2 border-t border-text-muted/30 pt-3">
          <label htmlFor="claim-code" className="text-sm font-bold text-text">
            Punya kode dari ponsel lama?
          </label>
          <input
            id="claim-code"
            type="text"
            value={claimInput}
            onChange={(e) => setClaimInput(e.target.value)}
            placeholder="ABCD-EFGH-JKLM"
            className="min-h-[48px] rounded-lg border-2 border-text-muted bg-bg px-3 py-2 font-mono text-base text-text"
          />
          <BigButton variant="secondary" onClick={handleClaimRecovery}>
            Pulihkan akun
          </BigButton>
        </div>
        {recoveryMsg && (
          <p role="status" className="text-sm font-bold text-text">
            {recoveryMsg}
          </p>
        )}
      </section>

      <BigButton
        variant="danger"
        size="large"
        disabled={deleting}
        onClick={() => setConfirmStep(1)}
      >
        Hapus seluruh data
      </BigButton>

      <ConfirmDialog
        open={confirmStep === 1}
        title="Hapus seluruh data?"
        message="Langkah 1 dari 2: seluruh profil, pengaturan, dan riwayat transkrip akan dihapus permanen."
        confirmLabel="Lanjutkan"
        onConfirm={handleDeleteAll}
        onCancel={() => setConfirmStep(0)}
      />

      <ConfirmDialog
        open={confirmStep === 2}
        title="Konfirmasi terakhir"
        message="Langkah 2 dari 2: tindakan ini tidak dapat dibatalkan. Hapus semua data sekarang?"
        confirmLabel={deleting ? "Menghapus..." : "Ya, hapus semua"}
        onConfirm={handleDeleteAll}
        onCancel={() => setConfirmStep(0)}
      />
    </PageShell>
  );
}

export default function PengaturanPage() {
  const { loading, profile, settings } = useRequireSession();

  if (loading || !profile) {
    return (
      <PageShell title="Pengaturan">
        <p role="status">Memuat pengaturan...</p>
      </PageShell>
    );
  }

  return <PengaturanContent key={profile.id} profile={profile} initialSettings={settings} />;
}
