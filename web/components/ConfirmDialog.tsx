"use client";

import { useEffect, useRef } from "react";
import { speak } from "@/lib/tts";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = "Hapus",
  cancelLabel = "Batal",
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const cancelBtnRef = useRef<HTMLButtonElement | null>(null);
  const triggerRef = useRef<Element | null>(null);

  useEffect(() => {
    if (open) {
      triggerRef.current = document.activeElement;
      speak(`${title}. ${message}`);
      setTimeout(() => cancelBtnRef.current?.focus(), 0);
    } else if (triggerRef.current instanceof HTMLElement) {
      triggerRef.current.focus();
      triggerRef.current = null;
    }
  }, [open, title, message]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby="confirm-desc"
        className="w-full max-w-[400px] rounded-2xl border-2 border-danger bg-surface p-6 text-text shadow-xl"
      >
        <h2 id="confirm-title" className="text-xl font-extrabold text-danger">
          {title}
        </h2>
        <p id="confirm-desc" className="mt-3 text-base text-text">
          {message}
        </p>
        <div className="mt-6 flex flex-col gap-3">
          <button
            ref={cancelBtnRef}
            type="button"
            onClick={onCancel}
            className="min-h-[52px] w-full rounded-xl border-2 border-text-muted bg-bg px-4 py-2 text-lg font-bold text-text cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="min-h-[52px] w-full rounded-xl border-2 border-danger bg-danger px-4 py-2 text-lg font-bold text-bg cursor-pointer"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
