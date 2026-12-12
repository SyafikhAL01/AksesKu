"use client";

import { SpeakerLabel } from "./SpeakerLabel";

interface TranscriptLineProps {
  speakerLabel: string;
  speakerIndex?: number;
  text: string;
  timeLabel: string;
  userCalled?: boolean;
}

export function TranscriptLine({
  speakerLabel,
  speakerIndex = 0,
  text,
  timeLabel,
  userCalled = false,
}: TranscriptLineProps) {
  return (
    <article
      className={`rounded-xl bg-surface p-4 ${
        userCalled ? "border-4 border-primary" : "border border-text-muted/30"
      }`}
    >
      <div className="flex items-center justify-between gap-2 text-sm">
        <SpeakerLabel label={speakerLabel} speakerIndex={speakerIndex} />
        <span className="text-text-muted">{timeLabel}</span>
      </div>
      {userCalled && (
        <p className="mt-1 text-sm font-extrabold uppercase text-primary">
          Nama Anda disebut
        </p>
      )}
      <p className="mt-2 text-text">{text}</p>
    </article>
  );
}
