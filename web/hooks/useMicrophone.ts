"use client";

import { useCallback, useEffect, useRef, useState } from "react";

interface UseMicrophoneOptions {
  chunkSeconds?: number;
  onAudioChunk: (seq: number, base64Pcm16: string) => void;
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  const step = 0x8000;
  for (let i = 0; i < bytes.length; i += step) {
    binary += String.fromCharCode(...bytes.subarray(i, i + step));
  }
  return btoa(binary);
}

export function useMicrophone({ chunkSeconds = 3, onAudioChunk }: UseMicrophoneOptions) {
  const streamRef = useRef<MediaStream | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const nodeRef = useRef<AudioWorkletNode | null>(null);
  const seqRef = useRef(0);
  const onChunkRef = useRef(onAudioChunk);
  useEffect(() => {
    onChunkRef.current = onAudioChunk;
  }, [onAudioChunk]);

  const [active, setActive] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const stopMicrophone = useCallback(() => {
    if (nodeRef.current) {
      nodeRef.current.disconnect();
      nodeRef.current = null;
    }
    if (ctxRef.current) {
      ctxRef.current.close().catch(() => {});
      ctxRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setActive(false);
  }, []);

  const startMicrophone = useCallback(async (): Promise<boolean> => {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true },
        video: false,
      });
      streamRef.current = stream;

      const ctx = new AudioContext();
      ctxRef.current = ctx;
      await ctx.audioWorklet.addModule("/worklets/pcm-processor.js");

      const source = ctx.createMediaStreamSource(stream);
      const worklet = new AudioWorkletNode(ctx, "pcm-processor", {
        processorOptions: { targetRate: 16000, chunkSeconds },
      });
      nodeRef.current = worklet;
      seqRef.current = 0;

      worklet.port.onmessage = (ev) => {
        if (ev.data instanceof ArrayBuffer) {
          seqRef.current += 1;
          onChunkRef.current(seqRef.current, arrayBufferToBase64(ev.data));
        }
      };

      source.connect(worklet);
      setActive(true);
      return true;
    } catch {
      setError("Izin mikrofon ditolak atau mikrofon tidak tersedia. Aktifkan izin mikrofon di pengaturan peramban.");
      stopMicrophone();
      return false;
    }
  }, [chunkSeconds, stopMicrophone]);

  useEffect(() => {
    return () => stopMicrophone();
  }, [stopMicrophone]);

  return { active, error, startMicrophone, stopMicrophone };
}
