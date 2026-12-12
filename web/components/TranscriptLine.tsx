"use client";

import { SpeakerLabel } from "./SpeakerLabel";

interface TranscriptLineProps {
  speakerLabel: string;
  speakerIndex?: number;
  text: string;
  timeLabel: string;
  userCalled?: boolean;
  alignRight?: boolean;
}

export function TranscriptLine({
  speakerLabel,
  speakerIndex = 0,
  text,
  timeLabel,
  userCalled = false,
  alignRight = false,
}: TranscriptLineProps) {
  return (
    <div className={`flex w-full ${alignRight ? "justify-end" : "justify-start"}`}>
      <article
        className={`max-w-[85%] rounded-2xl p-3.5 shadow-sm sm:max-w-[75%] ${
          alignRight
            ? "rounded-br-xs bg-surface border border-primary/50"
            : "rounded-bl-xs bg-surface border border-text-muted/30"
        } ${userCalled ? "border-4 border-primary" : ""}`}
      >
        <div className="flex items-center justify-between gap-3 text-xs">
          <SpeakerLabel label={speakerLabel} speakerIndex={speakerIndex} />
          <span className="shrink-0 text-text-muted">{timeLabel}</span>
        </div>
        {userCalled && (
          <p className="mt-1 text-xs font-extrabold uppercase text-primary">
            Nama Anda disebut
          </p>
        )}
        <p className="mt-1.5 leading-relaxed text-text">{text}</p>
      </article>
    </div>
  );
}
