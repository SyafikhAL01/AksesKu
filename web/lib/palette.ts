export interface SpeakerStyle {
  number: number;
  color: string;
}

// Palet warna pembicara kontras >= 7,8:1 pada --surface (#162033) (PRD 19.2)
const SPEAKER_COLORS = [
  "#7DB7FF", // 1: biru
  "#FBBF24", // 2: kuning
  "#4ADE80", // 3: hijau
  "#F9A8D4", // 4: merah muda
  "#C4B5FD", // 5: ungu
  "#FDBA74", // 6+: jingga
];

export function getSpeakerStyle(index: number): SpeakerStyle {
  const safeIndex = Math.max(0, index);
  return {
    number: safeIndex + 1,
    color: SPEAKER_COLORS[safeIndex % SPEAKER_COLORS.length],
  };
}
