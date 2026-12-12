"use client";

import { getSpeakerStyle } from "@/lib/palette";

interface SpeakerLabelProps {
  label: string;
  speakerIndex?: number;
}

export function SpeakerLabel({ label, speakerIndex = 0 }: SpeakerLabelProps) {
  const style = getSpeakerStyle(speakerIndex);
  return (
    <span className="inline-flex items-center gap-2 font-bold" style={{ color: style.color }}>
      <span
        aria-hidden="true"
        className="inline-flex h-6 w-6 items-center justify-center rounded-full border text-xs font-extrabold"
        style={{ borderColor: style.color }}
      >
        {style.number}
      </span>
      <span>{label}</span>
    </span>
  );
}
