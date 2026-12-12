"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BigButton } from "@/components/BigButton";
import { PageShell } from "@/components/PageShell";
import { useRequireSession, type Profile } from "@/hooks/useRequireSession";
import { supabase } from "@/lib/supabase";
import { speak } from "@/lib/tts";

function ProfilContent({
  profile,
  onProfileUpdated,
}: {
  profile: Profile;
  onProfileUpdated: (p: Profile) => void;
}) {
  const [name, setName] = useState(profile.display_name);
  const [defaultMode, setDefaultMode] = useState<"tunanetra" | "tunarungu">(profile.default_mode);
  const [emergencyContact, setEmergencyContact] = useState(profile.emergency_contact ?? "");
  const [sessionCount, setSessionCount] = useState(0);
  const [speakerCount, setSpeakerCount] = useState(0);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadCounts() {
      const [{ count: trCount }, { count: spCount }] = await Promise.all([
        supabase.from("transcripts").select("id", { count: "exact", head: true }),
        supabase.from("speakers").select("id", { count: "exact", head: true }),
      ]);
      if (!active) return;
      setSessionCount(trCount ?? 0);
      setSpeakerCount(spCount ?? 0);
    }
    loadCounts();
    return () => {
      active = false;
    };
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (trimmed.length < 1 || trimmed.length > 50) {
      const msg = "Nama tidak boleh kosong (1 sampai 50 karakter).";
      setStatusMsg(msg);
      speak(msg);
      return;
    }

    setSaving(true);
    setStatusMsg(null);
    const { data, error: updErr } = await supabase
      .from("profiles")
      .update({
        display_name: trimmed,
        default_mode: defaultMode,
        emergency_contact: emergencyContact.trim() || null,
      })
      .eq("id", profile.id)
      .select()
      .single();
    setSaving(false);

    if (updErr || !data) {
      const msg = "Gagal menyimpan profil.";
      setStatusMsg(msg);
      speak(msg);
      return;
    }
    onProfileUpdated(data as Profile);
    setStatusMsg("Profil tersimpan.");
    speak("Profil tersimpan.");
  }

  return (
    <PageShell title="Profil Saya" liveMessage={statusMsg ?? undefined}>
      <form onSubmit={handleSave} className="flex flex-col gap-5" noValidate>
        <div className="flex flex-col gap-2">
          <label htmlFor="profil-name" className="font-bold text-text">
            Nama
          </label>
          <input
            id="profil-name"
            type="text"
            maxLength={50}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="min-h-[48px] rounded-xl border-2 border-text-muted bg-surface px-4 py-2 text-lg text-text"
          />
        </div>

        <fieldset className="flex flex-col gap-3">
          <legend className="font-bold text-text">Mode utama</legend>
          <label className="flex min-h-[48px] cursor-pointer items-center gap-3 rounded-xl border-2 border-text-muted bg-surface px-4 py-2">
            <input
              type="radio"
              name="profil_mode"
              value="tunanetra"
              checked={defaultMode === "tunanetra"}
              onChange={() => setDefaultMode("tunanetra")}
              className="h-5 w-5"
            />
            <span className="font-bold">Tunanetra</span>
          </label>
          <label className="flex min-h-[48px] cursor-pointer items-center gap-3 rounded-xl border-2 border-text-muted bg-surface px-4 py-2">
            <input
              type="radio"
              name="profil_mode"
              value="tunarungu"
              checked={defaultMode === "tunarungu"}
              onChange={() => setDefaultMode("tunarungu")}
              className="h-5 w-5"
            />
            <span className="font-bold">Tunarungu</span>
          </label>
        </fieldset>

        <div className="flex flex-col gap-2">
          <label htmlFor="emergency-contact" className="font-bold text-text">
            Kontak darurat (opsional, contoh: Ibu|08123456789)
          </label>
          <input
            id="emergency-contact"
            type="text"
            value={emergencyContact}
            onChange={(e) => setEmergencyContact(e.target.value)}
            placeholder="Nama|Nomor HP"
            className="min-h-[48px] rounded-xl border-2 border-text-muted bg-surface px-4 py-2 text-lg text-text"
          />
        </div>

        <section className="flex justify-between rounded-xl bg-surface p-4 text-base text-text-muted">
          <span>Jumlah sesi: <strong className="text-text">{sessionCount}</strong></span>
          <span>Pembicara: <strong className="text-text">{speakerCount}</strong></span>
        </section>

        {statusMsg && (
          <p role="status" className="rounded-xl border border-success bg-surface p-3 font-bold text-success">
            {statusMsg}
          </p>
        )}

        <BigButton type="submit" size="large" disabled={saving}>
          {saving ? "Menyimpan..." : "Simpan"}
        </BigButton>
      </form>

      <Link
        href="/riwayat/transkrip"
        className="inline-flex min-h-[52px] w-full items-center justify-center rounded-xl border-2 border-text-muted bg-surface px-4 py-2 text-lg font-bold text-text"
      >
        Riwayat Transkrip
      </Link>

      <Link
        href="/riwayat/suara"
        className="inline-flex min-h-[52px] w-full items-center justify-center rounded-xl border-2 border-text-muted bg-surface px-4 py-2 text-lg font-bold text-text"
      >
        Riwayat Data Suara
      </Link>

      <Link
        href="/pengaturan"
        className="inline-flex min-h-[52px] w-full items-center justify-center rounded-xl border-2 border-text-muted bg-surface px-4 py-2 text-lg font-bold text-text"
      >
        Buka Pengaturan
      </Link>
    </PageShell>
  );
}

export default function ProfilPage() {
  const { loading, profile, setProfile, error } = useRequireSession();

  if (loading) {
    return (
      <PageShell title="Profil Saya">
        <p role="status">Memuat profil...</p>
      </PageShell>
    );
  }

  if (error || !profile) {
    return (
      <PageShell title="Profil Saya">
        <p role="alert" className="text-danger">
          {error || "Profil tidak ditemukan."}
        </p>
      </PageShell>
    );
  }

  return <ProfilContent key={profile.id} profile={profile} onProfileUpdated={setProfile} />;
}
