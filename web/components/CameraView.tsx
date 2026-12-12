"use client";

import type { RefObject } from "react";

interface CameraViewProps {
  videoRef: RefObject<HTMLVideoElement | null>;
  active: boolean;
}

export function CameraView({ videoRef, active }: CameraViewProps) {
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
