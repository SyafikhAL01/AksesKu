/**
 * Port TypeScript dari backend/app/logic/ untuk mode offline (TN-17, PRD 6.5).
 * Harus memiliki perilaku identik dengan versi Python (diuji lewat Vitest).
 */
import type { Distance, Position } from "@/lib/protocol";

export interface Box {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface OfflineItem {
  label: string;
  position: Position;
  distance: Distance;
  confidence: number;
  danger: boolean;
}

export const NEAR_AREA_RATIO = 0.2;
export const MID_AREA_RATIO = 0.05;
const VEHICLES = new Set(["bicycle", "car", "motorcycle", "bus", "truck", "train"]);
const JARAK_RANK: Record<Distance, number> = { dekat: 0, sedang: 1, jauh: 2 };

export const LABEL_ID_OFFLINE: Record<string, string> = {
  person: "orang",
  bicycle: "sepeda",
  car: "mobil",
  motorcycle: "motor",
  bus: "bus",
  train: "kereta",
  truck: "truk",
  chair: "kursi",
  bottle: "botol",
  cup: "cangkir",
  laptop: "laptop",
  "cell phone": "ponsel",
};

export function posisi(box: Box, frameW: number): Position {
  const cx = (box.x1 + box.x2) / 2 / frameW;
  if (cx < 1 / 3) return "kiri";
  if (cx < 2 / 3) return "tengah";
  return "kanan";
}

export function jarak(
  box: Box,
  frameW: number,
  frameH: number,
  near = NEAR_AREA_RATIO,
  mid = MID_AREA_RATIO
): Distance {
  const area = Math.max(0, box.x2 - box.x1) * Math.max(0, box.y2 - box.y1);
  const ratio = area / (frameW * frameH);
  if (ratio >= near) return "dekat";
  if (ratio >= mid) return "sedang";
  return "jauh";
}

export function isDanger(label: string, pos: Position, dist: Distance): boolean {
  if (VEHICLES.has(label) && (dist === "dekat" || dist === "sedang")) return true;
  return dist === "dekat" && pos === "tengah";
}

export function urutkan(items: OfflineItem[]): OfflineItem[] {
  return [...items].sort((a, b) => {
    if (a.danger !== b.danger) return a.danger ? -1 : 1;
    if (JARAK_RANK[a.distance] !== JARAK_RANK[b.distance]) {
      return JARAK_RANK[a.distance] - JARAK_RANK[b.distance];
    }
    return b.confidence - a.confidence;
  });
}

function frasa(item: OfflineItem): string {
  const name = LABEL_ID_OFFLINE[item.label] ?? item.label;
  return `${name} di ${item.position}, ${item.distance}`;
}

export function susunKalimat(items: OfflineItem[], maxItems = 3): string {
  const picked = items.slice(0, maxItems);
  if (picked.length === 0) return "";
  const bahaya = picked.filter((i) => i.danger);
  const biasa = picked.filter((i) => !i.danger);
  const bagian: string[] = [];
  if (bahaya.length > 0) {
    bagian.push(`Awas, ada ${bahaya.map(frasa).join("; ")}.`);
  }
  if (biasa.length > 0) {
    const awalan = bahaya.length > 0 ? "Juga ada " : "Ada ";
    bagian.push(`${awalan}${biasa.map(frasa).join("; ")}.`);
  }
  return bagian.join(" ");
}
