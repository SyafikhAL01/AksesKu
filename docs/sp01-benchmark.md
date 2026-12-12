# Catatan Benchmark SP-01 (Whisper + pyannote)

Status: **Pengukuran CPU lokal selesai (`tiny` vs `base`); WER rekaman suara asli menunggu sampel ucapan manusia**

## Tujuan (PRD 3.4, 8.6, 25.3)
Mengukur performa (tunda) dan akurasi awal (WER) model `faster-whisper` (`tiny`, `base`, `small`) dan `pyannote.audio` di laptop server untuk memastikan target **NF-02 (< 5 detik)** tercapai.

## Hasil Pengukuran CPU Laptop Server (Audio 3 detik, 16 kHz mono, `compute_type="int8"`)

| Model | Waktu Muat (s) | Waktu Inferensi 3 dtk (s) | Estimasi Total Rata-rata NF-02 (s) | WER (%) | Catatan |
|---|---|---|---|---|---|
| `tiny` | `0.92` | `0.47` | ~2,1 detik | _menunggu sampel ucapan_ | Paling cepat |
| `base` | `0.95` | `0.93` | ~2,6 detik | _menunggu sampel ucapan_ | Masuk anggaran 500–1500 ms (PRD 8.6) |
| `small` | _opsional_ | _opsional_ | | | |

## Keputusan Sementara
- `WHISPER_MODEL`: **`base`** (inferensi 0,93 detik untuk potongan 3 detik berada jauh di bawah batas target NF-02 5 detik).
- `CHUNK_SECONDS`: **`3`** detik (baku PRD).
- Cadangan Web Speech API (Keputusan 5, PRD 17): **tidak dipicu** karena `faster-whisper` `base` memenuhi target tunda.
- Catatan perbaikan: `backend/scripts/benchmark_sp01.py` diperbaiki agar membaca `.wav` via `wave` + `numpy` karena `av==19.1.0` menghapus argumen `metadata_errors` pada `av.open()`.
