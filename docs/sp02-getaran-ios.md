# Catatan Spike SP-02: Perilaku Vibration API di iOS dan Android

Status: **Menunggu pengujian perangkat fisik oleh `[Manusia]` (Sprint 2)**

## Tujuan (PRD 3.4, 15.1 R-01, 19.5, 25.3)
Memverifikasi dukungan `navigator.vibrate(pattern)` pada peramban target:
- Android (Chrome)
- iPhone (iOS Safari & Chrome iOS)

## Skenario Uji
1. Buka halaman `/pengaturan` di ponsel, periksa apakah label `"Getaran (tidak didukung peramban ini)"` muncul atau aktif.
2. Buka konsol atau uji pola getar `[200, 100, 200]` dan `[300, 150, 300, 150, 300]`.
3. Pastikan ketika `navigator.vibrate` tidak didukung, **tidak ada galat** dan peringatan tetap tersampaikan lewat suara (Mode Tunanetra) atau sorotan visual (Mode Tunarungu).

## Hasil Pengujian

| Perangkat & Peramban | `navigator.vibrate` Tersedia? | Getar Fisik Terasa? | Catatan Fallback |
|---|---|---|---|
| Android (Chrome) | _belum diuji_ | | |
| iPhone (iOS Safari) | _belum diuji_ | | |
