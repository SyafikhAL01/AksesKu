"use client";

import { useEffect, useState } from "react";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { PageShell } from "@/components/PageShell";
import { SpeakerLabel } from "@/components/SpeakerLabel";
import { useRequireSession } from "@/hooks/useRequireSession";
import { supabase } from "@/lib/supabase";

interface TranscriptRow {
  id: string;
  mode: "tunanetra" | "tunarungu";
  started_at: string;
  ended_at: string | null;
}

interface LineRow {
  id: string;
  speaker_label: string;
  text: string;
  offset_ms: number;
  is_user_called: boolean;
}

interface DetectionRow {
  id: string;
  sentence: string;
  is_danger: boolean;
  created_at: string;
}

function speakerIndexFromLabel(label: string): number {
  const m = /(\d+)/.exec(label);
  return m ? Math.max(0, Number(m[1]) - 1) : 0;
}

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatOffset(ms: number): string {
  const sec = Math.max(0, Math.floor(ms / 1000));
  return `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`;
}

export default function RiwayatTranskripPage() {
  const { loading, profile } = useRequireSession();
  const [filter, setFilter] = useState<"all" | "tunanetra" | "tunarungu">("all");
  const [sessions, setSessions] = useState<TranscriptRow[]>([]);
  const [opened, setOpened] = useState<TranscriptRow | null>(null);
  const [lines, setLines] = useState<LineRow[]>([]);
  const [detections, setDetections] = useState<DetectionRow[]>([]);
  const [deleteTarget, setDeleteTarget] = useState<TranscriptRow | null>(null);
  const [statusMsg, setStatusMsg] = useState("");

  useEffect(() => {
    if (!profile) return;
    let active = true;
    async function load() {
      let query = supabase
        .from("transcripts")
        .select("id, mode, started_at, ended_at")
        .order("started_at", { ascending: false });
      if (filter !== "all") {
        query = query.eq("mode", filter);
      }
      const { data } = await query;
      if (active) setSessions((data ?? []) as TranscriptRow[]);
    }
    load();
    return () => {
      active = false;
    };
  }, [profile, filter]);

  async function openSession(row: TranscriptRow) {
    setOpened(row);
    setLines([]);
    setDetections([]);
    if (row.mode === "tunarungu") {
      const { data } = await supabase
        .from("transcript_lines")
        .select("id, speaker_label, text, offset_ms, is_user_called")
        .eq("transcript_id", row.id)
        .order("offset_ms", { ascending: true });
      setLines((data ?? []) as LineRow[]);
    } else {
      const { data } = await supabase
        .from("detection_logs")
        .select("id, sentence, is_danger, created_at")
        .eq("transcript_id", row.id)
        .order("created_at", { ascending: true });
      setDetections((data ?? []) as DetectionRow[]);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    const id = deleteTarget.id;
    const { error } = await supabase.from("transcripts").delete().eq("id", id);
    setDeleteTarget(null);
    if (error) {
      setStatusMsg("Gagal menghapus sesi.");
      return;
    }
    setSessions((prev) => prev.filter((s) => s.id !== id));
    if (opened?.id === id) setOpened(null);
    setStatusMsg("Sesi berhasil dihapus.");
  }

  function formatOpenedText(): string {
    if (!opened) return "";
    if (opened.mode === "tunarungu") {
      return lines.map((l) => `[${formatOffset(l.offset_ms)}] ${l.speaker_label}: ${l.text}`).join("\n");
    }
    return detections
      .map((d) => `${d.is_danger ? "[BAHAYA] " : ""}${d.sentence}`)
      .join("\n");
  }

  async function copyOpened() {
    const text = formatOpenedText();
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setStatusMsg("Transkrip disalin ke papan klip.");
    } catch {
      setStatusMsg("Gagal menyalin otomatis.");
    }
  }

  function downloadOpened() {
    const text = formatOpenedText();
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

  if (loading || !profile) {
    return (
      <PageShell title="Riwayat Transkrip">
        <p role="status">Memuat...</p>
      </PageShell>
    );
  }

  return (
    <PageShell title="Riwayat Transkrip" liveMessage={statusMsg}>
      <fieldset className="flex flex-wrap gap-2">
        <legend className="mb-2 font-bold text-text">Filter mode</legend>
        {(
          [
            ["all", "Semua"],
            ["tunanetra", "Tunanetra"],
            ["tunarungu", "Tunarungu"],
          ] as const
        ).map(([val, label]) => (
          <button
            key={val}
            type="button"
            aria-pressed={filter === val}
            onClick={() => setFilter(val)}
            className={`min-h-[48px] flex-1 rounded-xl border-2 px-3 py-2 font-bold cursor-pointer ${
              filter === val
                ? "border-primary bg-primary text-primary-text"
                : "border-text-muted bg-surface text-text"
            }`}
          >
            {label}
          </button>
        ))}
      </fieldset>

      {sessions.length === 0 ? (
        <p className="rounded-xl bg-surface p-4 text-text-muted">Belum ada sesi transkrip.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {sessions.map((s) => (
            <li key={s.id} className="rounded-xl border border-text-muted/30 bg-surface p-4">
              <p className="font-bold text-text">
                {formatDateTime(s.started_at)} —{" "}
                {s.mode === "tunanetra" ? "Tunanetra" : "Tunarungu"}
              </p>
              <div className="mt-3 flex gap-3">
                <button
                  type="button"
                  onClick={() => openSession(s)}
                  className="min-h-[48px] flex-1 rounded-lg bg-primary px-3 py-2 font-bold text-primary-text cursor-pointer"
                >
                  Buka
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(s)}
                  className="min-h-[48px] rounded-lg border-2 border-danger px-4 py-2 font-bold text-danger cursor-pointer"
                >
                  Hapus
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {opened && (
        <section aria-label="Detail sesi" className="flex flex-col gap-3 rounded-xl border-2 border-primary bg-surface p-4">
          <h2 className="text-lg font-extrabold text-primary">
            Isi Sesi ({opened.mode === "tunanetra" ? "Tunanetra" : "Tunarungu"})
          </h2>
          {(lines.length > 0 || detections.length > 0) && (
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={copyOpened}
                className="min-h-[48px] rounded-lg border-2 border-text-muted bg-bg px-3 py-2 font-bold text-text cursor-pointer"
              >
                Salin
              </button>
              <button
                type="button"
                onClick={downloadOpened}
                className="min-h-[48px] rounded-lg border-2 border-text-muted bg-bg px-3 py-2 font-bold text-text cursor-pointer"
              >
                Unduh .txt
              </button>
            </div>
          )}
          {opened.mode === "tunarungu" ? (
            lines.length === 0 ? (
              <p className="text-text-muted">Tidak ada baris ucapan.</p>
            ) : (
              <ol className="flex flex-col gap-3">
                {lines.map((l) => (
                  <li key={l.id} className="rounded-lg bg-bg p-3">
                    <div className="flex items-center justify-between text-sm">
                      <SpeakerLabel
                        label={l.speaker_label}
                        speakerIndex={speakerIndexFromLabel(l.speaker_label)}
                      />
                      <span className="text-text-muted">{formatOffset(l.offset_ms)}</span>
                    </div>
                    <p className="mt-1 text-text">{l.text}</p>
                  </li>
                ))}
              </ol>
            )
          ) : detections.length === 0 ? (
            <p className="text-text-muted">Tidak ada catatan deteksi.</p>
          ) : (
            <ol className="flex flex-col gap-3">
              {detections.map((d) => (
                <li key={d.id} className="rounded-lg bg-bg p-3">
                  {d.is_danger && (
                    <span className="mr-2 font-extrabold uppercase text-danger">Bahaya:</span>
                  )}
                  <span className="text-text">{d.sentence}</span>
                </li>
              ))}
            </ol>
          )}
        </section>
      )}

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Hapus sesi ini?"
        message="Seluruh baris transkrip atau catatan deteksi pada sesi ini akan ikut terhapus."
        confirmLabel="Hapus sesi"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </PageShell>
  );
}
