import { supabase } from "./supabase";

export interface AiConfig {
  httpUrl: string;
  wsUrl: string;
}

const CONFIG_CACHE_TTL_MS = 60_000;

let cachedConfig: { value: AiConfig; expiresAt: number } | null = null;

export function clearAiConfigCache(): void {
  cachedConfig = null;
}

export async function loadAiConfig(forceRefresh = false): Promise<AiConfig> {
  const now = Date.now();
  if (!forceRefresh && cachedConfig && cachedConfig.expiresAt > now) {
    return cachedConfig.value;
  }

  const { data, error } = await supabase
    .from("app_config")
    .select("key, value")
    .in("key", ["ai_http_url", "ai_ws_url"]);

  if (error || !data) {
    throw new Error("Konfigurasi server tidak dapat dibaca");
  }

  const map = Object.fromEntries(data.map((r) => [r.key, r.value]));
  if (!map["ai_http_url"] || !map["ai_ws_url"]) {
    throw new Error("Alamat server AI belum diatur");
  }

  const value: AiConfig = {
    httpUrl: map["ai_http_url"],
    wsUrl: map["ai_ws_url"],
  };
  cachedConfig = { value, expiresAt: now + CONFIG_CACHE_TTL_MS };
  return value;
}
