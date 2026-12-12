"use client";

import { useEffect, useRef, type RefObject } from "react";
import type { DetectedItem } from "@/lib/protocol";

interface CameraViewProps {
  videoRef: RefObject<HTMLVideoElement | null>;
  active: boolean;
  fullScreen?: boolean;
  items?: DetectedItem[];
}

export function CameraView({
  videoRef,
  active,
  fullScreen = false,
  items = [],
}: CameraViewProps) {
  const overlayRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = overlayRef.current;
    if (!canvas || !fullScreen) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const w = (canvas.width = canvas.clientWidth || window.innerWidth);
    const h = (canvas.height = canvas.clientHeight || window.innerHeight);
    ctx.clearRect(0, 0, w, h);

    if (!active) return;

    // 1. Garis patokan perkiraan jarak meter di layar
    const guides: Array<{ yRatio: number; label: string }> = [
      { yRatio: 0.42, label: "~5 m (batas jangkauan)" },
      { yRatio: 0.58, label: "~2 m (sedang)" },
      { yRatio: 0.76, label: "~1 m (dekat)" },
    ];
    ctx.save();
    ctx.font = "bold 12px system-ui, sans-serif";
    for (const g of guides) {
      const y = Math.round(h * g.yRatio);
      ctx.strokeStyle = "rgba(250, 204, 21, 0.45)";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(16, y);
      ctx.lineTo(w - 16, y);
      ctx.stroke();
      ctx.fillStyle = "rgba(11, 18, 32, 0.7)";
      const tw = ctx.measureText(g.label).width + 10;
      ctx.fillRect(16, y - 20, tw, 18);
      ctx.fillStyle = "#FACC15";
      ctx.fillText(g.label, 21, y - 7);
    }
    ctx.restore();

    // 2. Kotak deteksi YOLO (jika ada)
    ctx.save();
    ctx.font = "bold 13px system-ui, sans-serif";
    for (const item of items) {
      if (!item.box) continue;
      const [nx1, ny1, nx2, ny2] = item.box;
      const x1 = nx1 * w;
      const y1 = ny1 * h;
      const bw = (nx2 - nx1) * w;
      const bh = (ny2 - ny1) * h;

      const color = item.danger ? "#FCA5A5" : "#FACC15";
      ctx.strokeStyle = color;
      ctx.lineWidth = item.danger ? 4 : 2.5;
      ctx.strokeRect(x1, y1, bw, bh);

      const mLabel = item.meters !== undefined ? ` ~${item.meters}m` : "";
      const tag = `${item.label}${mLabel}`;
      const tw = ctx.measureText(tag).width + 12;
      ctx.fillStyle = "rgba(11, 18, 32, 0.85)";
      ctx.fillRect(x1, Math.max(0, y1 - 22), tw, 22);
      ctx.fillStyle = color;
      ctx.fillText(tag, x1 + 6, Math.max(15, y1 - 6));
    }
    ctx.restore();
  }, [active, fullScreen, items]);

  if (fullScreen) {
    return (
      <div aria-hidden="true" className="fixed inset-0 z-0 bg-bg">
        <video
          ref={videoRef}
          playsInline
          muted
          className={`h-full w-full object-cover ${active ? "block" : "hidden"}`}
        />
        {!active && (
          <div className="flex h-full w-full items-center justify-center bg-bg text-sm text-text-muted">
            Kamera nonaktif
          </div>
        )}
        <canvas
          ref={overlayRef}
          className="pointer-events-none absolute inset-0 h-full w-full"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-bg/45 via-transparent to-bg/55" />
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className="overflow-hidden rounded-xl border-2 border-text-muted/40 bg-surface"
    >
      <video
        ref={videoRef}
        playsInline
        muted
        className={`aspect-video w-full object-cover ${active ? "block" : "hidden"}`}
      />
      {!active && (
        <div className="flex aspect-video items-center justify-center text-sm text-text-muted">
          Pratinjau kamera nonaktif
        </div>
      )}
    </div>
  );
}
