"""Skrip benchmark SP-01: mengukur tunda dan WER awal faster-whisper + pyannote.audio di laptop server.
Jalankan secara manual dari folder backend/:
  python scripts/benchmark_sp01.py --audio path/ke/rekaman.wav --ref "transkrip acuan"
"""
import argparse
import time


def word_error_rate(ref: str, hyp: str) -> float:
    r = ref.lower().split()
    h = hyp.lower().split()
    if not r:
        return 0.0
    dp = [[0] * (len(h) + 1) for _ in range(len(r) + 1)]
    for i in range(len(r) + 1):
        dp[i][0] = i
    for j in range(len(h) + 1):
        dp[0][j] = j
    for i in range(1, len(r) + 1):
        for j in range(1, len(h) + 1):
            cost = 0 if r[i - 1] == h[j - 1] else 1
            dp[i][j] = min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost)
    return dp[len(r)][len(h)] / len(r) * 100.0


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--audio", required=True, help="Berkas WAV 16 kHz mono")
    parser.add_argument("--model", default="base", choices=["tiny", "base", "small"])
    parser.add_argument("--ref", default="", help="Transkrip manual untuk hitung WER")
    args = parser.parse_args()

    import wave

    import numpy as np
    from faster_whisper import WhisperModel

    with wave.open(args.audio, "rb") as wf:
        pcm = wf.readframes(wf.getnframes())
    audio_f32 = np.frombuffer(pcm, dtype="<i2").astype(np.float32) / 32768.0

    t0 = time.perf_counter()
    model = WhisperModel(args.model, device="cpu", compute_type="int8")
    t_load = time.perf_counter() - t0

    t1 = time.perf_counter()
    segments, _ = model.transcribe(audio_f32, language="id", beam_size=1, vad_filter=True)
    text = " ".join(s.text.strip() for s in segments).strip()
    t_infer = time.perf_counter() - t1

    print(f"Model: {args.model} | Load: {t_load:.2f}s | Inferensi: {t_infer:.2f}s")
    print(f"Hasil: {text}")
    if args.ref:
        wer = word_error_rate(args.ref, text)
        print(f"WER: {wer:.2f}%")


if __name__ == "__main__":
    main()
