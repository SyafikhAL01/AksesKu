# Catatan Benchmark SP-01 (Whisper + pyannote)

Status: **Menunggu pengujian di laptop server oleh `[Manusia]`**

## Tujuan (PRD 3.4, 8.6, 25.3)
Mengukur performa (tunda) dan akurasi awal (WER) model `faster-whisper` (`tiny`, `base`, `small`) dan `pyannote.audio` di laptop server untuk memastikan target **NF-02 (< 5 detik)** tercapai.

## Cara Menjalankan
1. Aktifkan `.venv` di `backend/` dan instal `pip install -r requirements.txt`.
2. Siapkan rekaman uji WAV 16 kHz mono bahasa Indonesia (mis. 3–10 detik) dan transkrip manualnya.
3. Jalankan:
   ```bash
   python scripts/benchmark_sp01.py --audio rekaman/uji.wav --model base --ref "teks acuan"
   ```
4. Catat hasil pada tabel di bawah ini dan tentukan `WHISPER_MODEL` serta `CHUNK_SECONDS`.

## Hasil Pengukuran

| Model | Waktu Muat (s) | Waktu Inferensi (s) | Estimasi Total NF-02 (s) | WER (%) | Catatan |
|---|---|---|---|---|---|
| `tiny` | _belum diuji_ | | | | |
| `base` | _belum diuji_ | | | | |
| `small` | _belum diuji_ | | | | |

## Keputusan Akhir
- `WHISPER_MODEL`: _menunggu hasil_
- `CHUNK_SECONDS`: _menunggu hasil (baku 3 detik)_
- Cadangan Web Speech API (Keputusan 5, PRD 17): _belum dipicu_
