import { beforeEach, describe, expect, it, vi } from "vitest";
import { clearAiConfigCache, loadAiConfig } from "@/lib/config";
import { getSpeakerStyle } from "@/lib/palette";
import { supabase } from "@/lib/supabase";

describe("lib/palette", () => {
  it("mengembalikan warna dan nomor pembicara berulang setelah 6", () => {
    expect(getSpeakerStyle(0)).toEqual({ number: 1, color: "#7DB7FF" });
    expect(getSpeakerStyle(6)).toEqual({ number: 7, color: "#7DB7FF" });
  });
});

describe("lib/config", () => {
  beforeEach(() => {
    clearAiConfigCache();
    vi.restoreAllMocks();
  });

  it("melakukan cache konfigurasi selama 60 detik dan memuat ulang saat forceRefresh", async () => {
    const inMock = vi.fn().mockResolvedValue({
      data: [
        { key: "ai_http_url", value: "https://a.trycloudflare.com" },
        { key: "ai_ws_url", value: "wss://a.trycloudflare.com" },
      ],
      error: null,
    });
    const selectMock = vi.fn().mockReturnValue({ in: inMock });
    vi.spyOn(supabase, "from").mockReturnValue({ select: selectMock } as never);

    const first = await loadAiConfig();
    const second = await loadAiConfig();
    expect(first).toEqual({
      httpUrl: "https://a.trycloudflare.com",
      wsUrl: "wss://a.trycloudflare.com",
    });
    expect(second).toEqual(first);
    expect(inMock).toHaveBeenCalledTimes(1);

    await loadAiConfig(true);
    expect(inMock).toHaveBeenCalledTimes(2);
  });
});
