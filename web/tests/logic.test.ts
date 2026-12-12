import { describe, expect, it } from "vitest";
import { isDanger, jarak, posisi, susunKalimat, urutkan } from "@/lib/logic/posisiJarak";

describe("web/lib/logic (paritas dengan backend/tests/test_logic.py)", () => {
  it("menentukan posisi kiri, tengah, kanan", () => {
    expect(posisi({ x1: 0, y1: 0, x2: 100, y2: 100 }, 640)).toBe("kiri");
    expect(posisi({ x1: 270, y1: 0, x2: 370, y2: 100 }, 640)).toBe("tengah");
    expect(posisi({ x1: 500, y1: 0, x2: 600, y2: 100 }, 640)).toBe("kanan");
  });

  it("memperkirakan jarak dekat, sedang, jauh", () => {
    expect(jarak({ x1: 0, y1: 0, x2: 300, y2: 300 }, 640, 480)).toBe("dekat");
    expect(jarak({ x1: 0, y1: 0, x2: 150, y2: 150 }, 640, 480)).toBe("sedang");
    expect(jarak({ x1: 0, y1: 0, x2: 50, y2: 50 }, 640, 480)).toBe("jauh");
  });

  it("mengurutkan bahaya dan menyusun kalimat sama dengan Python", () => {
    expect(isDanger("motorcycle", "kiri", "dekat")).toBe(true);
    expect(isDanger("chair", "tengah", "dekat")).toBe(true);
    expect(isDanger("chair", "kiri", "dekat")).toBe(false);
    expect(isDanger("car", "kiri", "jauh")).toBe(false);

    const hasil = urutkan([
      { label: "chair", position: "kanan", distance: "jauh", confidence: 0.9, danger: false },
      { label: "motorcycle", position: "kiri", distance: "dekat", confidence: 0.87, danger: true },
    ]);
    expect(hasil[0].label).toBe("motorcycle");
    expect(susunKalimat(hasil)).toBe("Awas, ada motor di kiri, dekat. Juga ada kursi di kanan, jauh.");
  });
});
