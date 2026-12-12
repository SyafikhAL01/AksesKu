"use client";

import { useEffect, useState } from "react";
import { BigButton } from "@/components/BigButton";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { PageShell } from "@/components/PageShell";
import { useRequireSession } from "@/hooks/useRequireSession";
import { supabase } from "@/lib/supabase";

interface SpeakerRow {
  id: string;
  name: string;
  created_at: string;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function RiwayatSuaraPage() {
  const { loading, profile } = useRequireSession();
  const [speakers, setSpeakers] = useState<SpeakerRow[]>([]);
  const [deleteTarget, setDeleteTarget] = useState<SpeakerRow | null>(null);
  const [confirmAll, setConfirmAll] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");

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

  async function deleteOne() {
    if (!deleteTarget) return;
    const id = deleteTarget.id;
    const { error } = await supabase.from("speakers").delete().eq("id", id);
    setDeleteTarget(null);
    if (error) {
      setStatusMsg("Gagal menghapus pembicara.");
      return;
    }
    setSpeakers((prev) => prev.filter((s) => s.id !== id));
    setStatusMsg("Data suara pembicara telah dihapus.");
  }

  async function deleteAll() {
    if (!profile) return;
    const { error } = await supabase.from("speakers").delete().eq("owner_id", profile.id);
    setConfirmAll(false);
    if (error) {
      setStatusMsg("Gagal menghapus semua data suara.");
      return;
    }
    setSpeakers([]);
    setStatusMsg("Seluruh data suara pembicara telah dihapus.");
  }

  if (loading || !profile) {
    return (
      <PageShell title="Riwayat Data Suara">
        <p role="status">Memuat...</p>
      </PageShell>
    );
  }

  return (
    <PageShell title="Riwayat Data Suara" liveMessage={statusMsg}>
      <p className="text-sm text-text-muted">
        Yang tersimpan hanya ciri suara (voiceprint), bukan rekaman audio. Menghapus pembicara
        menghapus voiceprint-nya secara permanen.
      </p>

      {speakers.length === 0 ? (
        <p className="rounded-xl bg-surface p-4 text-text-muted">
          Belum ada pembicara terdaftar.
        </p>
      ) : (
        <>
          <ul className="flex flex-col gap-3">
            {speakers.map((s) => (
              <li
                key={s.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-text-muted/30 bg-surface p-4"
              >
                <div>
                  <p className="font-bold text-text">{s.name}</p>
                  <p className="text-sm text-text-muted">Didaftar {formatDate(s.created_at)}</p>
                </div>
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

          <BigButton variant="danger" size="large" onClick={() => setConfirmAll(true)}>
            Hapus Semua
          </BigButton>
        </>
      )}

      {statusMsg && (
        <p role="status" className="rounded-xl border border-success bg-surface p-3 font-bold text-success">
          {statusMsg}
        </p>
      )}

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Hapus data suara?"
        message={`Voiceprint milik ${deleteTarget?.name ?? ""} akan dihapus permanen.`}
        confirmLabel="Hapus"
        onConfirm={deleteOne}
        onCancel={() => setDeleteTarget(null)}
      />

      <ConfirmDialog
        open={confirmAll}
        title="Hapus semua data suara?"
        message="Seluruh pembicara terdaftar dan voiceprint-nya akan dihapus permanen."
        confirmLabel="Hapus semua"
        onConfirm={deleteAll}
        onCancel={() => setConfirmAll(false)}
      />
    </PageShell>
  );
}
