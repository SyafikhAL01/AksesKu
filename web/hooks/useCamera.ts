"use client";

import { useCallback, useEffect, useRef, useState } from "react";

interface UseCameraOptions {
  fps?: number;
  frameWidth?: number;
  jpegQuality?: number;
  onFrame: (seq: number, w: number, h: number, base64Jpeg: string) => void;
}

export function useCamera({
  fps = 3,
  frameWidth = 480,
  jpegQuality = 0.6,
  onFrame,
}: UseCameraOptions) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const wakeLockRef = useRef<WakeLockSentinel | null>(null);
  const seqRef = useRef(0);
  const onFrameRef = useRef(onFrame);
  useEffect(() => {
    onFrameRef.current = onFrame;
  }, [onFrame]);

  const [active, setActive] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const stopCamera = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (wakeLockRef.current) {
      wakeLockRef.current.release().catch(() => {});
      wakeLockRef.current = null;
    }
    setActive(false);
  }, []);

  const startCamera = useCallback(async (): Promise<boolean> => {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment", width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }

      if ("wakeLock" in navigator) {
        navigator.wakeLock.request("screen").then((wl) => {
          wakeLockRef.current = wl;
        }).catch(() => {});
      }

      if (!canvasRef.current) {
        canvasRef.current = document.createElement("canvas");
      }

      seqRef.current = 0;
      timerRef.current = setInterval(() => {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        if (!video || !canvas || video.videoWidth === 0) return;

        const scale = frameWidth / video.videoWidth;
        const w = Math.round(frameWidth);
        const h = Math.round(video.videoHeight * scale);
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.drawImage(video, 0, 0, w, h);

        const dataUrl = canvas.toDataURL("image/jpeg", jpegQuality);
        const base64 = dataUrl.split(",")[1];
        if (!base64) return;
        seqRef.current += 1;
        onFrameRef.current(seqRef.current, w, h, base64);
      }, Math.round(1000 / fps));

      setActive(true);
      return true;
    } catch {
      setError("Izin kamera ditolak atau kamera tidak tersedia. Aktifkan izin kamera di pengaturan peramban.");
      stopCamera();
      return false;
    }
  }, [fps, frameWidth, jpegQuality, stopCamera]);

  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

  return { videoRef, active, error, startCamera, stopCamera };
}
