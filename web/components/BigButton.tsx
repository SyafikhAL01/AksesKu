"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";
import { speak } from "@/lib/tts";

interface BigButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  variant?: "primary" | "secondary" | "danger";
  size?: "large" | "normal";
  disabledReason?: string;
  voiceFeedback?: string;
}

export function BigButton({
  children,
  variant = "primary",
  size = "normal",
  disabled,
  disabledReason,
  voiceFeedback,
  onClick,
  className = "",
  ...rest
}: BigButtonProps) {
  const base =
    "w-full rounded-xl font-bold px-5 py-3 text-left flex items-center justify-between gap-3 transition-opacity select-none cursor-pointer";
  const heightCls = size === "large" ? "min-h-[72px] text-xl" : "min-h-[52px] text-lg";
  const variantCls =
    variant === "primary"
      ? "bg-primary text-primary-text"
      : variant === "danger"
        ? "bg-surface text-danger border-2 border-danger"
        : "bg-surface text-text border-2 border-text-muted";
  const disabledCls = disabled ? "opacity-60 cursor-not-allowed" : "";

  return (
    <button
      type="button"
      aria-disabled={disabled ? "true" : undefined}
      onClick={(e) => {
        if (disabled) {
          e.preventDefault();
          if (disabledReason) speak(disabledReason);
          return;
        }
        if (voiceFeedback) speak(voiceFeedback);
        onClick?.(e);
      }}
      className={`${base} ${heightCls} ${variantCls} ${disabledCls} ${className}`}
      {...rest}
    >
      <span className="flex-1 text-center">{children}</span>
    </button>
  );
}
