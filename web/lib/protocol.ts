export type Mode = "tunanetra" | "tunarungu";
export type Position = "kiri" | "tengah" | "kanan";
export type Distance = "dekat" | "sedang" | "jauh";

export interface StartSettings {
  confidence_threshold?: number; // baku 0.5
  fps?: number; // 2 sampai 5, baku 3
  chunk_seconds?: number; // 2 sampai 5, baku 3
  sample_rate?: 16000;
  target_label?: string | null; // TN-09
}

export type ClientMessage =
  | { type: "auth"; token: string }
  | { type: "start"; mode: Mode; settings: StartSettings }
  | { type: "frame"; seq: number; w: number; h: number; data: string }
  | { type: "audio"; seq: number; sample_rate: 16000; data: string }
  | { type: "speech_text"; text: string }
  | { type: "command"; name: "ocr" | "summary" }
  | { type: "ping" }
  | { type: "stop" };

export interface DetectedItem {
  label: string;
  confidence: number;
  position: Position;
  distance: Distance;
  danger: boolean;
  meters?: number;
  box?: [number, number, number, number];
}

export type NoticeCode = "image_unclear" | "low_light" | "blurry" | "covered" | "no_text";
export type ErrorCode =
  | "auth_failed"
  | "bad_message"
  | "bad_state"
  | "payload_too_large"
  | "model_loading"
  | "rate_limited"
  | "internal";

export type ServerMessage =
  | { type: "ready"; session_id?: string }
  | { type: "busy"; message: string }
  | { type: "detections"; seq: number; items: DetectedItem[]; sentence: string; speak: boolean; log_id?: string }
  | {
      type: "transcript";
      seq: number;
      speaker_label: string;
      speaker_id: string | null;
      text: string;
      start_ms: number;
      end_ms: number;
      user_called: boolean;
    }
  | { type: "notice"; code: NoticeCode; message: string }
  | { type: "error"; code: ErrorCode; message: string }
  | { type: "info"; kind: "ocr" | "summary"; text: string; speak: boolean }
  | { type: "pong" };
