# Kebutuhan Dataset Rilis 3 (`TN-18`, `TN-19`) — `[Manusia]`

Berkas bobot model hasil pelatihan (`*.pt`, `*.onnx`) **tidak masuk repositori** (diabaikan `.gitignore`).

## TN-18: Pengenalan Uang Kertas Rupiah
- **Kelas (7 nominal beredar):** `1000`, `2000`, `5000`, `10000`, `20000`, `50000`, `100000`.
- **Target data awal (usulan PRD 6.5):** ~150 gambar per kelas dari berbagai sudut dan cahaya.
- **Lisensi:** diperiksa oleh Product Owner bila memakai dataset publik.
- **Pemasangan:** set `YOLO_MONEY_WEIGHTS=path/ke/money.pt` di `backend/.env`.

## TN-19: Objek Lokal Khusus Kampus
- **Kelas:** tangga, lubang atau selokan terbuka, angkutan umum (angkot).
- **Target data awal (usulan PRD 6.5):** ~200 gambar per kelas dari koridor/jalan kampus.
- **Pemasangan:** set `YOLO_WEIGHTS=path/ke/lokal.pt` di `backend/.env`.
- **Evaluasi wajib (`NF-06`):** laporkan presisi dan recall per kelas beserta kasus gagal.
