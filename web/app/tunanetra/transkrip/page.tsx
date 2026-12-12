"use client";

import { useEffect, useState } from "react";
import { PageShell } from "@/components/PageShell";
import { useRequireSession } from "@/hooks/useRequireSession";
import { supabase } from "@/lib/supabase";

interface TranscriptRow {
  id: string;
  started_at: string;
  ended_at: string | null;
}

interface DetectionLogRow {
  id: string;
  sentence: string;
  is_danger: boolean;
  flagged_wrong: boolean;
  created_at: string;
}

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDuration(start: string, end: string | null): string {
  if (!end) return "Berlangsung";
  const sec = Math.max(0, Math.round((new Date(end).getTime() - new Date(start).getTime()) / 1000));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return m > 0 ? `${m} mnt ${s} dtk` : `${s} dtk`;
}

export default function TunanetraTranskripPage() {
  const { loading, profile } = useRequireSession();
  const [sessions, setSessions] = useState<TranscriptRow[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [logs, setLogs] = useState<DetectionLogRow[]>([]);
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    if (!profile) return;
    let active = true;
    async function load() {
      const { data } = await supabase
        .from("transcripts")
        .select("id, started_at, ended_at")
        .eq("mode", "tunanetra")
        .order("started_at", { ascending: false });
      if (!active) return;
      const rows = (data ?? []) as TranscriptRow[];
      setSessions(rows);
      if (rows.length > 0) setSelectedId(rows[0].id);
      setFetching(false);
    }
    load();
    return () => {
      active = false;
    };
  }, [profile]);

  useEffect(() => {
    if (!selectedId) return;
    let active = true;
    async function loadLogs() {
      const { data } = await supabase
        .from("detection_logs")
        .select("id, sentence, is_danger, flagged_wrong, created_at")
        .eq("transcript_id", selectedId)
        .order("created_at", { ascending: true });
      if (!active) return;
      setLogs((data ?? []) as DetectionLogRow[]);
    }
    loadLogs();
    return () => {
      active = false;
    };
  }, [selectedId]);

  async function flagWrong(logId: string) {
    const { error } = await supabase
      .from("detection_logs")
      .update({ flagged_wrong: true })
      .eq("id", logId);
    if (!error) {
      setLogs((prev) =>
        prev.map((l) => (l.id === logId ? { ...l, flagged_wrong: true } : l))
      );
    }
  }

  if (loading || !profile) {
    return (
      <PageShell title="Transkrip Tunanetra">
        <p role="status">Memuat...</p>
      </PageShell>
    );
  }

  return (
    <PageShell title="Transkrip Tunanetra">
      {fetching ? (
        <p role="status" className="text-text-muted">Memuat daftar sesi...</p>
      ) : sessions.length === 0 ? (
        <p className="rounded-xl bg-surface p-4 text-text-muted">
          Belum ada riwayat sesi Mode Tunanetra.
        </p>
      ) : (
        <>
          <section aria-label="Daftar sesi tunanetra" className="flex flex-col gap-2">
            <h2 className="text-lg font-bold text-text">Pilih sesi</h2>
            <ul className="flex flex-col gap-2">
              {sessions.map((s) => (
                <li key={s.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(s.id)}
                    aria-pressed={selectedId === s.id}
                    className={`min-h-[48px] w-full rounded-xl border-2 px-4 py-2 text-left font-bold cursor-pointer ${
                      selectedId === s.id
                        ? "border-primary bg-surface text-primary"
                        : "border-text-muted/40 bg-surface text-text"
                    }`}
                  >
                    {formatDateTime(s.started_at)} — {formatDuration(s.started_at, s.ended_at)}
                  </button>
                </li>
              ))}
            </ul>
          </section>

          <section aria-label="Isi sesi terpilih" className="flex flex-col gap-3">
            <h2 className="text-lg font-bold text-text">Kalimat yang dibacakan</h2>
            {logs.length === 0 ? (
              <p className="rounded-xl bg-surface p-4 text-text-muted">
                Tidak ada kalimat tercatat pada sesi ini.
              </p>
            ) : (
              <ol className="flex flex-col gap-3">
                {logs.map((log) => (
                  <li
                    key={log.id}
                    className={`rounded-xl bg-surface p-4 ${
                      log.is_danger ? "border-2 border-danger" : "border border-text-muted/30"
                    }`}
                  >
                    <div className="flex items-center justify-between text-sm text-text-muted">
                      <span>{formatDateTime(log.created_at)}</span>
                      {log.is_danger && (
                        <span className="font-extrabold uppercase text-danger">Bahaya</span>
                      )}
                    </div>
                    <p className="mt-1 font-bold text-text">{log.sentence}</p>
                    <div className="mt-2">
                      {log.flagged_wrong ? (
                        <span className="text-sm font-bold text-text-muted">Ditandai salah</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => flagWrong(log.id)}
                          className="min-h-[48px] rounded-lg border-2 border-danger px-3 py-1 text-sm font-bold text-danger cursor-pointer"
                        >
                          Tandai deteksi salah
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </>
      )}
    </PageShell>
  );
}
