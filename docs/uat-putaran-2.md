# Checklist UAT Putaran 2 (`NFR-02`) & Penutupan Rilis 3

Status: **Menunggu pelaksanaan oleh `[Manusia]` (Sprint 5)**

## 1. Pengujian Fitur Rilis 3 (Opsional)
- [ ] `PL-07`: Buat kode pemulihan di perangkat A → daftar di perangkat B → klaim kode → data berpindah & kode lama tidak bisa dipakai lagi (`404`).
- [ ] `TN-16`: Isi kontak darurat di `/profil` → tekan **Darurat** di `/tunanetra` → pesan lokasi Google Maps terbuka di aplikasi pesan.
- [ ] `TN-17`: Logika deteksi offline (`web/lib/logic/`) lolos uji Vitest; salin `yolov8n-320.onnx` ke `web/public/models/`.
- [ ] `TN-18` / `TN-19`: Evaluasi bobot model kustom (bila dataset sudah dikumpulkan dan dilatih).
- [ ] `TR-08`: Salin transkrip ke papan klip dan unduh berkas `.txt` (`transkrip-YYYYMMDD-HHmm.txt`).

## 2. DoD Rilis (PRD 20.3)
- [ ] Tindak lanjut catatan UAT putaran 1 selesai.
- [ ] Tidak ada rahasia di repositori maupun bundel web (`NF-14`).
- [ ] Deploy produksi Vercel & `/health` menjawab `ready`.
- [ ] Tag rilis dipasang di GitHub.
