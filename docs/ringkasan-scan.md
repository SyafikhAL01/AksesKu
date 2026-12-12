# Ringkasan Pemahaman dan Audit PRD AksesKu

Sumber acuan: [`File MD/PRDAksesKu.md`](../File%20MD/PRDAksesKu.md) (versi 2.1, tanggal 12 Desember 2026).  
Catatan: Pada workspace saat ini berkas PRD berada di `File MD/PRDAksesKu.md` (belum ada `docs/PRD.md`).

---

## 1. Ringkasan Pemahaman PRD

### a. Produk dan Dua Mode (5 Kalimat)

AksesKu adalah platform web aksesibilitas seluler tanpa perangkat keras tambahan yang dirancang untuk membantu mahasiswa tunanetra dan tunarungu mengikuti aktivitas kampus secara mandiri. Pada **Mode Tunanetra**, kamera ponsel mengirim frame secara langsung ke server AI untuk mengenali objek sekitar lalu menyampaikannya dalam suara bahasa Indonesia lengkap dengan posisi (kiri, tengah, kanan), perkiraan jarak (dekat, sedang, jauh), serta prioritas peringatan bahaya. Pada **Mode Tunarungu**, mikrofon ponsel menangkap percakapan di sekitar dan mengirim potongan audio ke server AI untuk diubah menjadi teks bahasa Indonesia berlabel pembicara secara langsung, disertai getaran dan sorotan visual saat nama pengguna disebut atau ada peringatan penting. Platform ini menggunakan pendaftaran satu kali tanpa layar login ulang (akun anonim), menyimpan riwayat transkrip teks maupun kalimat deteksi, serta menjaga privasi dengan membuang gambar kamera dan audio mentah setelah diproses. AksesKu diposisikan sebagai alat bantu pelengkap—bukan pengganti tongkat putih, alat bantu dengar, atau pendamping manusia.

---

### b. Arsitektur: Komponen, Tempat Berjalan, dan Alur Data

#### Komponen dan Tempat Berjalan (PRD 8.1)

| Komponen | Peran | Tempat Berjalan | Penanggung Jawab |
|---|---|---|---|
| **Web (Next.js App Router, TypeScript)** | Antarmuka pengguna, akses kamera/mikrofon (`getUserMedia`), TTS (`Web Speech Synthesis`), getaran (`Vibration API`), klien WebSocket (`useAiSocket`) | Vercel (disajikan ke peramban ponsel) | Siti (Frontend) |
| **Supabase** | Autentikasi anonim (`signInAnonymously`), basis data PostgreSQL (7 tabel dasar), Row Level Security (RLS) | Supabase (layanan terkelola) | Maulana (skema & RLS) |
| **Backend (Python, FastAPI)** | Gerbang WebSocket, autentikasi token, batas sesi, inferensi YOLO, Whisper, dan pyannote, logika posisi/jarak/bahaya/filter/kalimat, penyimpanan hasil sesi ke Supabase | Laptop tim | Maulana (Backend & AI) |
| **Cloudflare Tunnel (`cloudflared`)** | Menyediakan alamat publik HTTPS dan `wss://` untuk laptop server tanpa membuka port | Laptop tim ke jaringan Cloudflare | Maulana |

**Pembagian Tugas:** Web membaca/menulis profil, pengaturan, dan riwayat langsung ke Supabase (dilindungi RLS). Backend hanya menangani koneksi WebSocket AI, endpoint HTTP AI (`/health`, `/api/speakers/enroll`, dan di Rilis 3 `/api/recovery/*`), serta menyimpan hasil sesi ke Supabase menggunakan `service_role` key. Alamat server AI dibaca web secara dinamis dari tabel `app_config` di Supabase.

#### Alur Data Kedua Mode (PRD 4.3, 4.4, 8.2)

1. **Mode Tunanetra (`/tunanetra` ↔ `WS /ws/tunanetra`):**
   - Peramban meminta izin kamera, membuka WebSocket ke `/ws/tunanetra`, mengirim pesan `auth` (token Supabase) lalu `start` (pengaturan `confidence_threshold`, `fps`, `target_label`), dan menerima `ready` (`session_id`).
   - Kamera mengirim 2–5 frame/detik (baku 3 fps) dalam format JPEG diperkecil (lebar baku 480 px, kualitas 0,6) terenkode base64.
   - Server membuang frame lama (hanya memproses frame terbaru), menjalankan YOLOv8, menyaring keyakinan `< 0,5`, menghitung posisi (`kiri`/`tengah`/`kanan`) & jarak (`dekat`/`sedang`/`jauh`), menandai & mengurutkan bahaya, menyaring pengulangan (`RepeatFilter`), dan menyusun kalimat bahasa Indonesia.
   - Server menyimpan kalimat ke `detection_logs` di Supabase, membuang gambar dari memori, dan mengirim pesan `detections` ke peramban.
   - Peramban membacakan kalimat lewat `Web Speech Synthesis` (peringatan `"Awas"` memotong antrean suara). Saat `stop`, sesi ditutup (`ended_at` diisi).

2. **Mode Tunarungu (`/tunarungu` ↔ `WS /ws/tunarungu`):**
   - Peramban meminta izin mikrofon, membuka WebSocket ke `/ws/tunarungu`, mengirim `auth` dan `start` (`chunk_seconds`, `sample_rate: 16000`), dan menerima `ready` (`session_id`) sementara server memuat voiceprint terdaftar milik pengguna.
   - `AudioWorklet` (`pcm-processor.js`) merekam audio dan mengubahnya menjadi potongan PCM 16-bit little-endian mono 16 kHz berdurasi 2–5 detik (baku 3 detik), lalu mengirimnya sebagai pesan `audio` (base64).
   - Server memproses potongan audio secara paralel: `faster-whisper` (`language="id"`, `beam_size=1`, `vad_filter=True`) mentranskripsi teks, sedangkan `pyannote` memisahkan segmen pembicara dan mencocokkan embedding terhadap `voiceprint` terdaftar (atau mengelompokkannya menjadi `Pembicara n`).
   - Server menggabungkan teks dan label pembicara, mengecek penyebutan nama pengguna atau kata kunci peringatan (`user_called`), menyimpan baris ke `transcript_lines`, **membuang audio mentah dari memori**, dan mengirim pesan `transcript` ke peramban.
   - Peramban menampilkan teks berlabel pembicara (warna, ikon, ukuran huruf sesuai `font_scale`) serta menggetarkan ponsel dan menyorot baris jika `user_called = true`.

---

### c. Teknologi per Lapisan dan Versi yang Belum Ditetapkan (PRD 8.3 & Lampiran B)

| Lapisan | Teknologi di PRD | Catatan Versi di PRD |
|---|---|---|
| **Frontend** | Next.js (App Router), TypeScript, React, `Web Speech Synthesis`, `Vibration API`, `AudioWorklet`, `@supabase/supabase-js`, `Vitest` (uji unit), `Playwright` (uji alur) | **Belum ditetapkan nomor versi pasti** (tertulis "Next.js versi terbaru", Node.js `>= 20`, gaya CSS Modules atau Tailwind belum diputuskan). |
| **Auth & Basis Data** | Supabase (`signInAnonymously`, PostgreSQL, RLS), `@supabase/supabase-js` | **Belum ditetapkan nomor versi pasti** untuk `@supabase/supabase-js` dan Supabase CLI. |
| **Backend Web & API** | Python 3.11, FastAPI, Uvicorn, Pydantic v2, `supabase` (Python), `pydantic-settings` | **Belum ditetapkan versi pasti**; `requirements.txt` masih rentang longgar (`fastapi>=0.110`, `uvicorn[standard]>=0.29`, `pydantic>=2.6`, `pydantic-settings>=2.2`, `supabase>=2.4`). |
| **Deteksi Objek** | YOLOv8 varian ringan (`yolov8n`) via paket `ultralytics`, `numpy`, `opencv-python-headless` | **Belum ditetapkan versi pasti** (`ultralytics>=8.2`, `numpy>=1.26`, `opencv-python-headless>=4.9`). Varian akhir ditetapkan setelah SP-01. |
| **Suara ke Teks (STT)** | Whisper lokal via `faster-whisper` (`base` atau `small`/`tiny`) | **Belum ditetapkan versi pasti** (`faster-whisper>=1.0`). Ukuran model ditetapkan lewat SP-01. |
| **Pemisahan Pembicara** | `pyannote.audio` + `torch` (lokal, unduh model butuh `HF_TOKEN`) | **Belum ditetapkan versi pasti** (`pyannote.audio>=3.1`, `torch>=2.2`). |
| **Publikasi Laptop** | Cloudflare Tunnel (`cloudflared`) | **Belum ditetapkan versi pasti**. |
| **OCR (Rilis 2, TN-10)** | Tesseract atau EasyOCR (lokal) | **Belum dipilih dan belum ada versi** (diputuskan di Sprint 3 berdasarkan kecepatan). |
| **Model Peramban (Rilis 3, TN-17)** | ONNX Runtime Web (WebAssembly) + ekspor YOLOv8n ke ONNX | **Belum ditetapkan versi pasti**. |
| **Dev & CI** | `pytest`, `httpx`, `ruff`, GitHub Actions (`actions/checkout@v4`, `setup-node@v4`, `setup-python@v5`, `dorny/paths-filter@v3`) | `requirements-dev.txt` rentang longgar (`pytest>=8`, `httpx>=0.27`, `ruff>=0.4`). |

> **Aturan Penguncian Versi (PRD 8.3):** Versi aktual hasil instalasi pertama (EN-01) wajib dicatat ke `docs/VERSIONS.md` (`npm ls --depth=0`, `pip freeze`, versi `cloudflared`) dan dikunci melalui `package-lock.json` serta `requirements.txt` berversi tepat.

---

### d. Rencana 5 Sprint (43 Item, 186 SP) (PRD 3, 16.2, 25.3, 25.4)

| Sprint | Rilis | Jumlah Item | Jumlah SP | Daftar Item (ID dan SP) |
|---|---|---|---|---|
| **Sprint 1** | Rilis 1 (awal) | 15 item | **67 SP** | `EN-01` (2), `EN-02` (5), `EN-03` (3), `EN-04` (3), `SP-01` (8), `PL-01` (3), `PL-02` (2), `PL-03` (3), `PL-04` (3), `PL-06` (3), `TN-01` (8), `TN-02` (3), `TN-03` (5), `TN-05` (3), `TR-01` (13) |
| **Sprint 2** | Rilis 1 (selesai) | 9 item | **36 SP** | `TN-04` (3), `TN-06` (5), `TN-07` (3), `TN-08` (5), `TN-20` (3), `TR-02` (8), `TR-03` (3), `TR-07` (3), `SP-02` (3) |
| **Sprint 3** | Rilis 2 (awal) | 7 item | **33 SP** | `PL-05` (3), `TN-09` (5), `TN-10` (5), `TN-11` (5), `TN-12` (5), `TR-04` (5), `TR-05` (5) |
| **Sprint 4** | Rilis 2 (+ UAT Rilis 1) | 5 item (+ UAT putaran 1) | **14 SP** | `TN-13` (3), `TN-14` (3), `TN-15` (2), `TR-06` (3), `NFR-01` (3), `NFR-02` putaran 1 (0 SP, SP dihitung di Sprint 5) |
| **Sprint 5** | Rilis 3 (+ UAT putaran 2) | 7 item | **36 SP** | `PL-07` (5), `TN-16` (3), `TN-17` (8), `TN-18` (5), `TN-19` (8), `TR-08` (2), `NFR-02` putaran 2 (5) |
| **Total** | **3 Rilis** | **43 item** | **186 SP** | Cocok dengan PRD: 35 kebutuhan fungsional (`PL` 7, `TN` 20, `TR` 8) + 8 item teknis/pengujian (`EN` 4, `SP` 2, `NFR` 2) = **43 item, 186 SP**. |

---

### e. Daftar Aturan yang Tidak Boleh Dilanggar

1. **Privasi (NF-11, NF-12, PRD 12.2, 25.2):**
   - Audio mentah (baik streaming Mode Tunarungu maupun sampel pendaftaran pembicara) dan gambar kamera **tidak pernah disimpan** ke basis data maupun disk; hanya diproses di memori lalu dibuang.
   - Tidak boleh ada tabel atau kolom untuk menyimpan rekaman audio atau gambar kamera.
   - Pengenalan wajah / biometrik wajah di luar lingkup dan dilarang.
   - Persetujuan privasi (`consent_at`) wajib dicatat saat pendaftaran akun (`/daftar`) dan pendaftaran pembicara (`/tunarungu/pembicara`). Penghapusan pembicara atau seluruh data harus menghapus baris terkait di Supabase (cascade).
2. **Aksesibilitas (NF-07, NF-08, NF-09, PRD 19.1, 25.2):**
   - Mengacu **WCAG 2.2 Level AA**.
   - Target sentuh seluruh tombol/kontrol minimal **48 × 48 px**; tombol utama (Mulai/Berhenti dan 3 tombol Beranda) tinggi minimal **72 px**.
   - Rasio kontras teks normal minimal **4,5:1** (komponen UI dan teks besar minimal 3:1).
   - Satu `h1` per halaman, hierarki heading tidak melompat, urutan fokus logis dengan indikator fokus terlihat (garis 3 px, jarak 2 px).
   - Semua teks antarmuka bahasa Indonesia dengan `<html lang="id">`.
   - Perubahan dinamis (kalimat deteksi, transkrip, status server) wajib berada di wilayah `aria-live`.
   - Warna bukan satu-satunya penanda (label pembicara wajib memakai ikon + teks + warna).
   - Tidak ada layar kosong pada kondisi error/loading/server mati; hormati `prefers-reduced-motion`; tetap terbaca pada zoom 200% tanpa gulir horizontal.
3. **Kunci Rahasia dan Keamanan (NF-13, NF-14, NF-15, PRD 12.4, 25.2):**
   - `SUPABASE_SERVICE_ROLE_KEY`, `HF_TOKEN`, dan `RECOVERY_PEPPER` **hanya** ada di environment backend (`backend/.env`), **tidak pernah** di frontend, repositori Git, atau bundel web.
   - Frontend hanya memakai `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
   - RLS wajib aktif di semua tabel milik pengguna.
   - Semua koneksi memakai HTTPS dan `wss://`; backend memvalidasi header `Origin` pada WebSocket dan CORS `/health` ke `ALLOWED_ORIGINS` (domain produksi Vercel saja).
   - Token tidak dikirim melalui query string URL; pesan WebSocket pertama harus `auth`.
4. **Kontrak & Struktur Tetap (PRD Aturan Kesesuaian, 11.2, 25.2):**
   - **Kontrak WebSocket Rilis 1 tidak berubah** (`auth`, `start`, `frame`, `audio`, `stop`, `ping`, `ready`, `busy`, `detections`, `transcript`, `notice`, `error`, `pong`). Penambahan Rilis 2 bersifat aditif.
   - ID kebutuhan, prioritas, SP, pembagian Sprint, dan **tujuh tabel dasar** (`profiles`, `settings`, `speakers`, `transcripts`, `transcript_lines`, `detection_logs`, `app_config`) tidak diubah.
   - `backend/app/logic/` hanya berisi fungsi murni (dilarang mengimpor model AI, jaringan, atau Supabase) agar CI berjalan tanpa bobot model.
   - Bobot model (`*.pt`, `*.onnx`, dll.) dan rekaman suara uji tidak masuk repositori.

---

### f. Langkah yang Hanya Bisa Dikerjakan Manusia (`[Manusia]` di Bab 25.3)

- **Sprint 1:**
  - Membuat project Supabase, mengaktifkan **Anonymous Sign-Ins**, mengatur rate limit login anonim, dan menjalankan migrasi (`001_init.sql` + `seed.sql`).
  - Membuat akun Hugging Face dan menyetujui syarat lisensi model `pyannote` untuk mendapatkan `HF_TOKEN`.
  - Memasang `cloudflared` di laptop server.
  - Menghubungkan repositori GitHub ke Vercel (Root Directory: `web`, isi env var `NEXT_PUBLIC_*`).
  - Mengisi tabel `app_config` di Supabase dengan URL tunnel (`ai_http_url` dan `ai_ws_url`).
  - Mengatur proteksi cabang `main` di GitHub (wajib PR + status check CI).
  - Menjalankan benchmark **SP-01** di laptop server dan mencatat hasilnya ke `docs/sp01-benchmark.md`.
- **Sprint 2:**
  - Menguji getaran (`Vibration API`) di perangkat fisik iPhone (iOS/Safari) dan Android untuk **SP-02** serta mencatat hasilnya ke `docs/sp02-getaran-ios.md`.
  - Melakukan uji awal dengan pembaca layar **TalkBack** (Android) dan **VoiceOver** (iOS).
- **Sprint 3:**
  - Memutuskan pilihan OCR antara Tesseract atau EasyOCR berdasarkan uji kecepatan (8.3).
  - Merekam sampel suara uji (10–30 detik) dengan persetujuan untuk menguji TR-04/TR-05.
  - Menghubungi ULD/PLD UNJ untuk menjadwalkan UAT (mitigasi risiko 15.2).
- **Sprint 4:**
  - Melakukan uji screen reader menyeluruh (**NFR-01**).
  - Menjalankan **UAT putaran 1** bersama pengguna sasaran melalui ULD/PLD UNJ; Product Owner menerima atau menolak hasil Rilis 1.
- **Sprint 5:**
  - Mengumpulkan dan melabeli dataset uang kertas Rupiah (TN-18) dan objek lokal kampus (TN-19), serta pemeriksaan lisensi dataset oleh Product Owner.
  - Menjalankan **UAT putaran 2**, stabilisasi, dan deploy final.

---

## 2. Hasil Pemeriksaan Teliti PRD (Temuan & Usulan Penyelesaian)

### 2.1 Kontradiksi Antarbagian

| No | Bagian PRD | Masalah | Usulan Penyelesaian |
|---|---|---|---|
| 1 | **25.1, 25.2 vs Lokasi Berkas Aktual** | Bab 25.1 & 25.2 merujuk berkas PRD sebagai `docs/PRD.md`, sedangkan di repositori berkas berada di `File MD/PRDAksesKu.md` dan folder `docs/` belum ada. | Salin atau tautkan `File MD/PRDAksesKu.md` ke `docs/PRD.md` saat inisialisasi repo di Sprint 1, atau perbarui rujukan di `CLAUDE.md`. |
| 2 | **18.2 vs Lampiran C.6 (`core/config.py` & `ws/tunanetra.py`)** | Tabel 18.2 menamai parameter jumlah objek maksimal per kalimat sebagai `MAX_ITEMS_PER_SENTENCE`, sedangkan di `core/config.py` (C.6) dan `ws/tunanetra.py` dinamai `max_items` (`MAX_ITEMS`). | Tetapkan satu nama konsisten di `core/config.py` (misal `max_items_per_sentence` atau ubah tabel 18.2 menjadi `MAX_ITEMS`). |
| 3 | **11.2 vs 23.1 (Matriks Keterlacakan TR-02, TR-05)** | Kontrak pesan WebSocket `transcript` di 11.2 menggunakan field `speaker_label` dan `speaker_id`, namun tabel 23.1 baris TR-02 dan TR-05 menulis `transcript.speaker`. | Ikuti kontrak 11.2 (`speaker_label` dan `speaker_id`) di kode, dan anggap penulisan di 23.1 sebagai ringkasan teks. |
| 4 | **11.2 (`transcript`) vs 10.1 & 10.3 (`transcript_lines`)** | Pesan WebSocket `transcript` di 11.2 mengirim `start_ms` dan `end_ms`, sedangkan tabel `transcript_lines` hanya memiliki satu kolom waktu `offset_ms`. Tidak dijelaskan cara memetakannya. | Tetapkan bahwa `transcript_lines.offset_ms` menyimpan `start_ms` relatif terhadap `transcripts.started_at`. |
| 5 | **11.3 aturan 4 / NF-03 vs Lampiran C.6 (`ws/tunanetra.py`)** | Aturan 11.3 & NF-03 mewajibkan frame yang menumpuk dibuang dan hanya frame terbaru yang diproses. Namun pada kode referensi `ws/tunanetra.py` (baris 2882–2902), `ws.receive_text()` dan `yolo_detector.detect` berjalan sekuensial dalam satu `while True`, sehingga frame tetap mengantre di buffer socket saat YOLO bekerja. | Pisahkan penerima WebSocket (*reader task*) yang menimpa variabel `latest_frame` + `asyncio.Event`, dengan pekerja inferensi (*worker task*) yang hanya mengambil `latest_frame` terbaru. |
| 6 | **16.2 / 25.3 (Sprint 1 vs Sprint 2) vs Lampiran C.6 (`ws/tunanetra.py`)** | `TN-06` (Filter pengulangan) dan `TN-07` (Ambang keyakinan + pesan `"Gambar kurang jelas"`) adalah item **Sprint 2**, namun kode referensinya sudah aktif di `ws/tunanetra.py` (Sprint 1). | Konfirmasi ke PO: apakah di Sprint 1 filter/ambang dibiarkan aktif sesuai kerangka C.6 (karena kode sudah tersedia) atau dinonaktifkan dulu hingga Sprint 2. |
| 7 | **25.3 Sprint 1 vs 16.2 (`TR-01` vs `TR-02`/`TR-03`)** | Daftar berkas Sprint 1 di 25.3 mencantumkan `SpeakerLabel` dan `TranscriptLine` untuk `/tunarungu` sederhana, padahal pemisahan pembicara (`TR-02`) dan warna/ikon berbeda per pembicara (`TR-03`) baru masuk **Sprint 2**. | Di Sprint 1 (`TR-01`), tampilkan transkrip sederhana dengan label statis (misal `"Pembicara"` atau tanpa pewarnaan multi-pembicara), lalu lengkapi `SpeakerLabel` penuh di Sprint 2. |
| 8 | **5.4.3 vs Lampiran D (`web/lib/config.ts`)** | Subbab 5.4.3 mensyaratkan hasil pembacaan `app_config` di-cache di memori selama 60 detik dan dibaca ulang bila koneksi gagal, tetapi fungsi `loadAiConfig()` di Lampiran D belum mengimplementasikan cache tersebut. | Tambahkan cache memori 60 detik + parameter `forceRefresh` di `web/lib/config.ts` saat implementasi EN-01/PL-06. |
| 9 | **5.4.2 (`/daftar`) vs 19.4 (Aturan TTS iOS)** | 5.4.2 menyebut isi `/daftar` dibacakan otomatis saat halaman dibuka, sedangkan 19.4 menyatakan iOS memblokir suara sebelum ada gestur pengguna. | Tetap panggil TTS saat mount (berjalan di Android/desktop jika diizinkan), dan pastikan tombol `"Bacakan lagi"` fokus awal/mudah dijangkau untuk pengguna iOS. |

---

### 2.2 Hal yang Ambigu atau Belum Cukup Rinci untuk Dikodekan

| No | Bagian PRD | Apa yang Belum Rinci / Ambigu | Usulan Penyelesaian |
|---|---|---|---|
| 1 | **8.3 (Teknologi Frontend)** | Tertulis "CSS Modules atau Tailwind (Siti memilih satu, bagian 19)", belum ada keputusan final. | Pilih **Tailwind CSS** (bawaan `create-next-app`) dengan CSS variables di `globals.css` untuk token warna bagian 19.2. |
| 2 | **18.6 & Lampiran C (`ws/tunarungu.py`)** | Tidak ada kode referensi untuk `ws/tunarungu.py`, `whisper_stt.py`, `diarization.py`, dan `voiceprint.py`. Khususnya: cara penyambungan ekor audio 0,5 detik dan deduplikasi teks tumpang tindih, serta daftar frasa halusinasi Whisper yang dibuang. | Definisikan algoritma overlap trimming sederhana (berdasarkan timestamp kata dari `faster-whisper` atau pencocokan prefiks-sufiks kata) dan daftar frasa halusinasi awal sebelum mengkodekan TR-01. |
| 3 | **18.6 & 11.2 (TR-01 di Sprint 1 tanpa TR-02)** | Pada Sprint 1 hanya ada `TR-01` (Whisper), belum ada `TR-02` (pyannote). Belum ditentukan nilai `speaker_label` dan `speaker_id` yang dikirim server pada pesan `transcript` selama Sprint 1. | Tetapkan di Sprint 1: `speaker_label = "Pembicara 1"` dan `speaker_id = null`. |
| 4 | **Lampiran C.6 (`core/auth.py` & `core/supabase_client.py`)** | Kedua berkas inti ini tidak disertakan kode referensinya di Lampiran C.6. Pustaka `supabase` Python (`supabase>=2.4`) bersifat sinkron; jika dipanggil langsung di async FastAPI akan memblokir event loop. | Bungkus pemanggilan klien Supabase dengan `asyncio.to_thread(...)` atau gunakan klien asinkron `acreate_client` bila tersedia di versi `supabase` yang terpasang. |
| 5 | **9 & 25.3 (`core/schemas.py`)** | Berkas `backend/app/core/schemas.py` disebut di struktur folder dan daftar berkas Sprint 1, namun model Pydantic-nya belum ditulis di PRD. | Turunkan langsung model Pydantic v2 dari kontrak `web/lib/protocol.ts` di bagian 11.2. |
| 6 | **19.6 (`useMicrophone` & `pcm-processor.js`)** | Tidak ada kode referensi untuk `AudioWorkletProcessor`: ponsel sering merekam pada 44.1 kHz atau 48 kHz, sehingga perlu *downsampling* ke 16 kHz, konversi Float32 ke Int16 LE, dan pengumpulan chunk `CHUNK_SECONDS` sebelum dikirim. | Implementasikan *linear resampling* di `pcm-processor.js` ke 16 kHz dengan buffer ring `sample_rate * chunk_seconds` sampel sebelum mengirim ke main thread. |
| 7 | **5.4.11 & 19.9 (`/pengaturan`)** | Wireframe `/pengaturan` tidak memiliki tombol `[ SIMPAN ]` (berbeda dengan `/profil`), sementara KP PL-04 menyebut perubahan berlaku segera dan tersimpan di `settings`. | Simpan perubahan di `/pengaturan` secara otomatis (langsung untuk toggle/tombol +/- dan *debounce* ~400 ms untuk slider) disertai umpan balik status tersimpan. |
| 8 | **18.2 vs Lampiran B.2 & C.6** | Parameter `BRIGHTNESS_MIN`, `BLUR_VAR_MIN`, `COVERED_STD_MAX`, `MIN_SEGMENT_S`, `SAMPLE_RATE`, `CHUNK_SECONDS` ada di tabel 18.2 tetapi belum masuk di `core/config.py` (C.6) maupun `.env.example` (B.2). | Tambahkan seluruh parameter server dari 18.2 ke `core/config.py` (dengan nilai baku yang sama) saat Sprint terkait dikerjakan. |

---

### 2.3 Ketergantungan Antaritem yang Tidak Sesuai Urutan Sprint

| No | Bagian PRD | Masalah Ketergantungan | Usulan Penyelesaian |
|---|---|---|---|
| 1 | **16.3 & 25.3 vs 15.2 (`SP-01` vs `TR-01`)** | Di tabel 16.3 baris Sprint 1, `SP-01` (benchmark Whisper + pyannote) ditaruh di urutan (4) setelah `PL-01..PL-06` dan sebelum `TR-01` (urutan 6). Padahal risiko 15.2 menyebut `SP-01` harus dikerjakan **paling awal** karena menentukan pilihan model Whisper dan apakah cadangan Web Speech API (Keputusan 5) perlu dipakai. | Mulai `SP-01` paralel sejak hari pertama Sprint 1 (bersamaan dengan `EN-01`/`EN-02`), sebelum implementasi `TR-01`. |
| 2 | **3.1 & 16.2 (`TN-08` di Sprint 2 vs Fitur Sprint 1)** | `TN-08` (Antarmuka aksesibel: tombol besar, kontras tinggi, pembaca layar, perintah suara) ditempatkan di Sprint 2, tetapi seluruh halaman Sprint 1 (`PL-01..04`, `TN-01..05`) sudah wajib memenuhi aturan aksesibilitas 19.1 (`>= 48 px`, tombol utama `>= 72 px`, kontras `>= 4,5:1`, `aria-live`, `h1`). | Terapkan standar 19.1 sejak Sprint 1 pada `PageShell`, `BigButton`, dan `globals.css`; fokuskan `TN-08` di Sprint 2 pada perintah suara `"mulai"`/`"berhenti"` (`useVoiceCommand`) dan verifikasi pembaca layar menyeluruh pada `/tunanetra`. |
| 3 | **19.9 (`/profil`) vs 16.2 (`TR-04` di Sprint 3)** | Wireframe `/profil` (PL-03, Sprint 1) menampilkan `Pembicara: 2`, padahal fitur pendaftaran pembicara (`TR-04`) baru ada di Sprint 3. | Pada Sprint 1, query count ke tabel `speakers` tetap berjalan (mengembalikan `0`) atau tampilkan `"Pembicara terdaftar: 0"` karena tabel `speakers` sudah dibuat di `001_init.sql`. |

---

### 2.4 Pustaka atau Versi yang Kemungkinan Bermasalah

| No | Bagian PRD | Pustaka / API | Potensi Masalah | Usulan Penyelesaian |
|---|---|---|---|---|
| 1 | **8.3 & B.3** | `pyannote.audio>=3.1` + `torch>=2.2` + `numpy>=1.26` | `pyannote.audio` 3.x sering bermasalah bila `numpy >= 2.0` terinstal otomatis oleh `pip`, serta membutuhkan `torchaudio` yang serasi dan `ffmpeg`/`soundfile` di Windows. Selain itu model `pyannote/speaker-diarization-3.1` adalah *gated model* di Hugging Face. | Pin `numpy<2.0` bila terjadi error saat instalasi awal; pastikan `HF_TOKEN` sudah menyetujui lisensi kedua model pyannote; catat versi pasti di `docs/VERSIONS.md`. |
| 2 | **8.3 & B.3** | `ultralytics>=8.2` vs `opencv-python-headless>=4.9` | `ultralytics` secara default menarik `opencv-python` (non-headless) yang dapat berbenturan dengan `opencv-python-headless`. | Uji instalasi di `.venv` lokal saat EN-01/SP-01; gunakan salah satu secara konsisten di `requirements.txt` terkunci. |
| 3 | **8.3 & 15.1 (R-05)** | `faster-whisper>=1.0` di CPU laptop | Model `base` atau `small` di CPU tanpa GPU bisa melebihi anggaran 500–1500 ms per potongan 3 detik. | Ukur langsung di **SP-01**; siapkan opsi `WHISPER_MODEL=tiny`, `CHUNK_SECONDS=2`, atau cadangan Web Speech API (Keputusan 5 bagian 17). |
| 4 | **8.3 & D** | `create-next-app@latest` (Next.js / Tailwind v4 / React 19) | Versi terbaru dapat membawa perubahan konfigurasi (misal Tailwind v4 tanpa `tailwind.config.ts`) atau ketidakcocokan minor dengan paket uji. | Catat versi hasil instalasi di `docs/VERSIONS.md` pada EN-01 dan jangan lakukan upgrade mayor selama Sprint. |
| 5 | **7 (NF-17) & 19.5** | `Vibration API` (`navigator.vibrate`) di iOS Safari | Safari di iOS umumnya tidak mendukung `navigator.vibrate`. | Sudah dimitigasi oleh **SP-02** (Sprint 2) dan fallback visual/suara tanpa error. |
| 6 | **6.2 (TN-14) & 19.8** | `Battery Status API` & `SpeechRecognition` | `navigator.getBattery()` tidak didukung di iOS Safari/Firefox; `SpeechRecognition` bervariasi antarperamban mobile. | Pastikan mode hemat baterai punya tombol pengalih manual, dan perintah suara bersifat *progressive enhancement* (tombol utama selalu tersedia). |

---

### 2.5 Bagian Bertanda `[Usulan]` yang Perlu Diukur Sebelum Diputuskan

| No | Bagian PRD | Item / Parameter `[Usulan]` | Cara & Waktu Pengukuran |
|---|---|---|---|
| 1 | **6.1 (PL-02)** | Waktu keputusan pengecekan sesi `< 2 detik` pada koneksi normal. | Diukur pada uji manual / Playwright Sprint 1–2. |
| 2 | **6.2 (TN-03) & 18.2** | `NEAR_AREA_RATIO = 0.20` (dekat), `MID_AREA_RATIO = 0.05` (sedang). | Dikalibrasi lewat uji lapangan di koridor/jalan kampus (NF-06). |
| 3 | **7 (NF-04)** | Acuan awal akurasi transkripsi bahasa Indonesia `WER <= 10,99%`. | Diukur pada SP-01 dan rekaman kuliah/diskusi (Sprint 1 & 2). |
| 4 | **7 (NF-05)** | Pelaporan DER pemisahan pembicara tanpa target angka tetap. | Diukur pada SP-01 dan rekaman diskusi 2–3 pembicara (Sprint 1 & 2). |
| 5 | **7 (NF-06)** | Pelaporan presisi & recall deteksi objek per kelas; ambang `0,5` dapat disetel ulang. | Diukur pada video koridor/jalan kampus (Sprint 1–2). |
| 6 | **7 (NF-07, NF-09, NF-10)** | Target WCAG 2.2 AA, tombol minimal 48 px, kejelasan suara di tempat bising. | Diaudit dengan axe/Lighthouse (Sprint 1–4) dan diuji di UAT (Sprint 4). |
| 7 | **7 (NF-18) & 18.2** | `MAX_SESSIONS = 3` (batas sesi aktif awal). | Uji kapasitas 3, 5, dan 10 sesi bersamaan di laptop server. |
| 8 | **8.5 & 8.6** | Anggaran tunda NF-01 (total 300–850 ms, target `< 1000 ms`) & NF-02 (rata-rata 2,2–3,9 dtk, target `< 5 dtk`). | Diukur dengan stempel waktu pada SP-01 (30 percobaan TN, 20 percobaan TR). |
| 9 | **14.1** | Skor SUS (System Usability Scale) untuk kuesioner UAT. | Disepakati sebelum UAT putaran 1 (Sprint 4). |
| 10 | **14.2** | Penggunaan `Vitest` untuk uji unit `web/lib/`. | Diterapkan mulai Sprint 1 dan dievaluasi di CI. |
| 11 | **18.2** | `SPEAKER_MATCH_THRESHOLD = 0.70` dan `SESSION_CLUSTER_THRESHOLD = 0.65`. | Dikalibrasi lewat uji sampel suara pada Sprint 2 & 3 (TR-02, TR-05). |
| 12 | **18.2** | Heuristik kualitas kamera TN-13: `BRIGHTNESS_MIN = 40`, `BLUR_VAR_MIN = 60`, `COVERED_STD_MAX = 8`. | Dikalibrasi lewat uji kondisi gelap, buram, dan tertutup di Sprint 4. |
| 13 | **6.5** | Jumlah dataset awal Rilis 3: ~150 gambar/kelas (TN-18) dan ~200 gambar/kelas (TN-19). | Dievaluasi saat pengumpulan dataset Sprint 5. |
| 14 | **21.1** | Alat pengembangan (GitHub Actions, GitHub Projects, Vitest, Playwright, Figma, dll.). | Disahkan pada Sprint Planning 1. |

---

## 3. Daftar Pertanyaan untuk Pengguna (Urut dari yang Paling Menghambat Sprint 1)

1. **[Penghambat Kritis - EN-01 / Gaya Web]** Pada subbab 8.3 tertulis *"gaya dengan CSS Modules atau Tailwind (Siti memilih satu)"*. Apakah kita gunakan **Tailwind CSS** (dengan CSS variables di `globals.css` untuk token desain 19.2) sebagai standar di `web/`?
2. **[Penghambat Kritis - Akun & Kredensial Manusia]** Apakah project **Supabase**, akun **Vercel**, repositori **GitHub**, dan **HF_TOKEN** (dengan persetujuan lisensi model `pyannote`) sudah tersedia, atau kita mulai dari inisialisasi lokal dulu lalu berhenti di titik `[Manusia]` untuk pengisian kredensial dan deploy?
3. **[Penghambat Sprint 1 - Lokasi PRD & `CLAUDE.md`]** Di workspace saat ini PRD ada di `File MD/PRDAksesKu.md`, sedangkan Bab 25.1–25.2 merujuk `docs/PRD.md` dan `CLAUDE.md` di akar repo. Apakah boleh saat Sprint 1 dimulai saya menyalin/menautkan PRD ke `docs/PRD.md` (tetap menjaga `File MD/PRDAksesKu.md` utuh) dan membuat `CLAUDE.md`? *(Catatan: ada aturan workspace eksternal yang melarang mengubah `CLAUDE.md` yang sudah ada—saat ini di folder `AksesKu` belum ada `CLAUDE.md`, jadi membuat baru atau membiarkannya perlu konfirmasi Anda.)*
4. **[Teknis Sprint 1 - `ws/tunanetra.py` Scope]** Di Lampiran C.6, kode referensi `ws/tunanetra.py` sudah menyertakan `RepeatFilter` (TN-06) dan ambang `0,5` + `"Gambar kurang jelas"` (TN-07) yang sebenarnya item Sprint 2. Untuk Sprint 1, apakah kedua logika tersebut ikut dipasang sejak awal atau dipisah/diaktifkan di Sprint 2 sesuai backlog?
5. **[Teknis Sprint 1 - Perilaku `ws/tunanetra.py` Frame Drop]** Untuk memenuhi NF-03 ("frame yang menumpuk dibuang dan hanya frame terbaru diproses"), apakah Anda setuju saya memperbaiki pola loop di `ws/tunanetra.py` (memakai task pembaca terpisah yang menimpa `latest_frame` + `asyncio.Event`) dibanding kode contoh C.6 yang masih sekuensial?
6. **[Teknis Sprint 1 - `TR-01` tanpa `TR-02`]** Pada Sprint 1, `TR-01` (Whisper) dikerjakan tanpa `TR-02` (pyannote). Apakah disetujui jika `ws/tunarungu.py` mengirim `speaker_label: "Pembicara 1"` dan `speaker_id: null` untuk Sprint 1, dan bagaimana strategi pilihan antara membuang teks tumpang tindih pada ekor audio 0,5 detik?
7. **[Teknis Sprint 1 - `/pengaturan` Auto-save]** Karena wireframe `/pengaturan` (19.9) tidak memiliki tombol `Simpan` namun KP PL-04 menuntut perubahan langsung tersimpan ke `settings`, apakah perubahan di `/pengaturan` kita buat **auto-save**?

---

## 4. Usulan Rencana Kerja Sprint 1 (67 SP, Rilis 1)

Mengacu pada **Bab 16.3** dan **Bab 25.3** (dengan penyesuaian bahwa `SP-01` dimulai paralel sejak awal sesuai mitigasi risiko 15.2):

### 4.1 Urutan Item Sprint 1

1. **Tahap 1 — Fondasi Repo & Kerangka (`EN-01` 2 SP, `EN-04` 3 SP, `SP-01` 8 SP paralel):**
   - Inisialisasi struktur monorepo (`web/`, `backend/`, `supabase/`, `.github/`, `.gitignore`, `README.md`, `CLAUDE.md` jika disetujui).
   - Buat kerangka Next.js (`web/`), kerangka FastAPI minimal (`/health`, WS ping/pong), dan workflow CI (`.github/workflows/ci.yml`), template PR, serta `CODEOWNERS`.
   - Catat versi aktual ke `docs/VERSIONS.md` dan kunci dependensi.
   - **[Titik Berhenti Manusia #1]:** Setup project Supabase, Vercel, `cloudflared`, `HF_TOKEN`, isi `.env` & `app_config`, proteksi cabang `main`, serta menjalankan benchmark `SP-01` di laptop server (`docs/sp01-benchmark.md`).
2. **Tahap 2 — Basis Data, Keamanan & Batas Sesi (`EN-02` 5 SP, `EN-03` 3 SP):**
   - Pasang `supabase/migrations/001_init.sql`, `seed.sql`, dan `config.toml`.
   - Implementasikan `core/config.py`, `core/auth.py` (verifikasi token + cache 60 detik), `core/session_limit.py` (EN-03), `core/supabase_client.py`, dan `core/schemas.py`.
   - Uji unit `session_limit` dan `/health` (model tiruan).
3. **Tahap 3 — Platform Inti (`PL-01` 3 SP, `PL-02` 2 SP, `PL-03` 3 SP, `PL-04` 3 SP, `PL-06` 3 SP):**
   - Bangun `lib/supabase.ts`, `lib/config.ts` (cache 60 detik), `lib/tts.ts`, `lib/protocol.ts`, `lib/palette.ts`.
   - Bangun komponen dasar aksesibel: `PageShell`, `BigButton`, `ServerStatus`, `ConfirmDialog`.
   - Bangun hooks: `useRequireSession`, `useWarmup`, `useSpeech`.
   - Bangun halaman: `/`, `/daftar`, `/beranda`, `/profil`, `/pengaturan`.
4. **Tahap 4 — Mode Tunanetra Inti (`TN-01` 8 SP, `TN-02` 3 SP, `TN-03` 5 SP, `TN-05` 3 SP):**
   - Backend: `logic/label_id.py`, `logic/posisi_jarak.py`, `logic/kalimat_id.py`, `services/yolo_detector.py`, `ws/tunanetra.py` (dengan pembuangan frame lama), serta `tests/test_logic.py`.
   - Frontend: `useCamera.ts`, `useAiSocket.ts`, `CameraView.tsx`, halaman `/tunanetra`.
5. **Tahap 5 — Mode Tunarungu Inti (`TR-01` 13 SP):**
   - Backend: `services/whisper_stt.py` (dengan parameter hasil `SP-01`), `ws/tunarungu.py` (label sederhana `"Pembicara 1"`, buang audio setelah transkripsi).
   - Frontend: `public/worklets/pcm-processor.js`, `useMicrophone.ts`, `TranscriptLine.tsx`, halaman `/tunarungu` versi sederhana.

### 4.2 Berkas yang Akan Dibuat di Sprint 1

- **Akar & GitHub:** `.gitignore`, `README.md`, `docs/VERSIONS.md`, `docs/sp01-benchmark.md` (hasil uji manusia), `.github/workflows/ci.yml`, `.github/pull_request_template.md`, `.github/CODEOWNERS`.
- **Supabase:** `supabase/migrations/001_init.sql`, `supabase/seed.sql`, `supabase/config.toml`.
- **Backend:**
  - `backend/requirements.txt`, `backend/requirements-dev.txt`, `backend/.env.example`, `backend/Dockerfile` (opsional)
  - `backend/app/main.py`, `backend/app/api/health.py`
  - `backend/app/core/{config.py,auth.py,session_limit.py,supabase_client.py,schemas.py}`
  - `backend/app/logic/{label_id.py,posisi_jarak.py,kalimat_id.py}`
  - `backend/app/services/{yolo_detector.py,whisper_stt.py}`
  - `backend/app/ws/{tunanetra.py,tunarungu.py}`
  - `backend/tests/test_logic.py` (+ uji `health`, `auth`, `session_limit`)
- **Frontend (`web/`):**
  - `web/package.json`, `web/.env.example`, `web/public/worklets/pcm-processor.js`
  - `web/app/{layout.tsx,globals.css,page.tsx}`
  - `web/app/{daftar,beranda,tunanetra,tunarungu,profil,pengaturan}/page.tsx`
  - `web/components/{BigButton.tsx,CameraView.tsx,ServerStatus.tsx,PageShell.tsx,ConfirmDialog.tsx,TranscriptLine.tsx,SpeakerLabel.tsx}`
  - `web/hooks/{useCamera.ts,useMicrophone.ts,useAiSocket.ts,useWarmup.ts,useSpeech.ts,useRequireSession.ts}`
  - `web/lib/{supabase.ts,config.ts,tts.ts,protocol.ts,palette.ts}`
  - `web/tests/` (Vitest untuk `lib/`)

### 4.3 Perintah yang Akan Dijalankan di Sprint 1 (Setelah Tahap Baca Ini Disetujui)

- **Inisialisasi Repo & Web:**
  - `git init -b main` dan `git switch -c develop`
  - `npx create-next-app@latest web --ts --app --eslint --use-npm --import-alias "@/*"`
  - `cd web && npm install @supabase/supabase-js && npm install -D vitest`
  - Verifikasi web: `npm run lint`, `npx tsc --noEmit`, `npm test`, `npm run build`
- **Inisialisasi Supabase:**
  - `npx supabase init`
  - *(Setelah langkah manusia)* `npx supabase link --project-ref <ref-project>` dan `npx supabase db push`
- **Inisialisasi & Uji Backend:**
  - `python -m venv .venv` dan aktivasi `.venv`
  - `pip install -r requirements-dev.txt` (untuk CI/uji logika ringan)
  - `ruff check .` dan `pytest -q`
  - *(Untuk server AI lokal & SP-01)* `pip install -r requirements.txt` lalu `uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload`

### 4.4 Titik Berhenti untuk Langkah `[Manusia]` di Sprint 1

1. **Setelah kerangka proyek + migrasi SQL dibuat (`EN-01` / `EN-02`):**
   - Anda membuat project Supabase, mengaktifkan Anonymous Sign-Ins, mengatur rate limit anonim, dan menjalankan `001_init.sql` + `seed.sql`.
   - Anda membuat akun Hugging Face + menyetujui syarat model `pyannote` untuk mendapatkan `HF_TOKEN`.
   - Anda memasang `cloudflared`, mengisi `backend/.env` dan `web/.env.local`, menghubungkan repo ke Vercel (`Root Directory: web`), mengisi `app_config` di Supabase dengan URL tunnel, dan memproteksi cabang `main` di GitHub.
2. **Untuk `SP-01` (Benchmark Whisper + pyannote):**
   - Anda menjalankan backend + tunnel di laptop server fisik, menguji performa/tunda dan WER awal pada rekaman suara bahasa Indonesia, lalu mencatat hasilnya (atau memberikannya kepada saya) untuk `docs/sp01-benchmark.md` guna menetapkan `WHISPER_MODEL` dan `CHUNK_SECONDS`.
3. **Verifikasi akhir Sprint 1 (DoD Sprint):**
   - Anda menguji akses web dari HP melalui jaringan seluler (daftar anonim, tutup/buka ulang peramban langsung ke `/beranda`, cek status server, Mode Tunanetra, dan Mode Tunarungu sederhana).
