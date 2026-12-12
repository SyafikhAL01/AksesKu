"use client";

import type { RefObject } from "react";

interface CameraViewProps {
  videoRef: RefObject<HTMLVideoElement | null>;
  active: boolean;
  fullScreen?: boolean;
}

export function CameraView({ videoRef, active, fullScreen = false }: CameraViewProps) {
  if (fullScreen) {
    return (
      <div
        aria-hidden="true"
        className="fixed inset-0 z-0 bg-bg"
      >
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
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-bg/50 via-transparent to-bg/60" />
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
