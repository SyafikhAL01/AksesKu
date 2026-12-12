"use client";

import type { ServerHealthState } from "@/hooks/useWarmup";

interface ServerStatusProps {
  status: ServerHealthState;
  onRetry?: () => void;
}

const LABELS: Record<ServerHealthState, { icon: string; text: string; tone: string }> = {
  loading: { icon: "⏳", text: "Sedang menyiapkan, mohon tunggu", tone: "text-text-muted border-text-muted" },
  ready: { icon: "✓", text: "Siap digunakan", tone: "text-success border-success" },
  busy: { icon: "!", text: "Server sedang penuh, coba lagi sebentar", tone: "text-danger border-danger" },
  unavailable: { icon: "✕", text: "Server tidak tersedia", tone: "text-danger border-danger" },
};

export function ServerStatus({ status, onRetry }: ServerStatusProps) {
  const info = LABELS[status];
  return (
    <section
      aria-live="polite"
      className={`flex flex-col gap-3 rounded-xl border-2 bg-surface p-4 ${info.tone}`}
    >
      <div className="flex items-center gap-3 text-base font-bold">
        <span aria-hidden="true" className="text-xl">
          {info.icon}
        </span>
        <span>Status server: {info.text}</span>
      </div>
      {status === "unavailable" && onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="min-h-[48px] w-full rounded-lg bg-primary px-4 py-2 text-base font-bold text-primary-text cursor-pointer"
        >
          Coba lagi
        </button>
      )}
    </section>
  );
}
