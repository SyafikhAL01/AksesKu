# PRD AksesKu

**Platform aksesibilitas web untuk mahasiswa tunanetra dan tunarungu**

| | |
|---|---|
| **Versi** | 2.1 (siap implementasi; ditambal setelah audit terhadap Bagian 1 sampai 3) |
| **Tanggal** | 12 Desember 2026 |
| **Pengganti** | PRD AksesKu v1.0 (draft, 30 November 2026); v2.0 (12 Desember 2026) |
| **Pembaruan v2.1** | Anggaran tunda NF-02, user story, rincian Rilis 3 dan PL-07, wireframe teks, DoD Sprint dan Rilis, risiko tambahan, paket kerja per Sprint (bagian 25); daftar di 22.2 baris 13 sampai 27 |
| **Kelompok** | Kelompok 4, Kelas B, Rekayasa Perangkat Lunak, PTIK Universitas Negeri Jakarta |
| **Dosen pengampu** | Bambang Prasetya Adhi, S.Pd., M.Kom; Neng Ayu Herawati, S.Pd., M.T |
| **Product Owner** | Dea Annisyah Putri Hariyanto |
| **Scrum Master** | Naswa Ayunda Krisma Pratama |
| **Tim pengembang** | Revani Khoirunnisa Azzahra (UI/UX), Siti Kholifatun Nisa (Frontend), Maulana Syafikh Al Khudri (Backend dan AI), Keysha Putri Anjani (QA dan Dokumentasi) |
| **Dokumen acuan** | Bagian 1 (Perencanaan), Bagian 2 (Analisis Kebutuhan, Product Backlog, Perancangan Sistem), Bagian 3 (Rencana Implementasi, masih berjalan) |

> **Cara memakai dokumen ini.** PRD ini ditulis agar dapat langsung dipakai sebagai acuan membangun situs AksesKu: setiap fitur punya kriteria penerimaan, setiap halaman punya spesifikasi, skema basis data berupa SQL siap jalan, kontrak WebSocket berupa pesan JSON lengkap, dan logika inti disertai kode referensi yang sudah diuji. Bila diberikan ke asisten pengodean (misalnya Claude Code), berikan seluruh berkas ini dan minta pengerjaan **per Sprint** (bagian 16), bukan sekaligus. Ringkasan per Sprint, langkah manusia, dan isi `CLAUDE.md` ada di bagian 25.

> **Aturan kesesuaian.** Bagian 1 dan Bagian 2 sudah dikumpulkan dan tidak diubah. Karena itu seluruh ID kebutuhan (PL, TN, TR, NF, EN, SP, NFR), prioritas, rilis, Story Point, pembagian Sprint, tujuh tabel basis data, dan kontrak WebSocket pada PRD ini **sama dengan** dokumen tersebut. Bagian yang merupakan keputusan implementasi baru (bukan perubahan kebutuhan) ditandai **[Keputusan implementasi]**, dan nilai yang masih harus dikalibrasi lewat uji ditandai **[Usulan]**. Daftar perbedaan terhadap PRD v1.0 ada di bagian 22.

## Daftar isi

1. Ringkasan produk
2. Pengguna sasaran dan prinsip desain
3. Ruang lingkup, prioritas, dan rilis
4. Alur pengguna
5. Sitemap dan spesifikasi halaman
6. Kebutuhan fungsional (35 butir)
7. Kebutuhan nonfungsional (19 butir)
8. Arsitektur sistem
9. Struktur folder
10. Model data dan basis data (SQL lengkap)
11. Kontrak API dan WebSocket
12. Autentikasi dan privasi
13. Deploy dan operasional
14. Pengujian dan kriteria penerimaan
15. Risiko dan mitigasi
16. Rencana rilis, Sprint, dan Product Backlog (43 item, 186 SP)
17. Keputusan atas pertanyaan terbuka
18. Logika inti dan parameter
19. Spesifikasi antarmuka dan aksesibilitas
20. Definition of Ready dan Definition of Done
21. Manajemen kode dan kolaborasi
22. Catatan kesesuaian dan perbedaan dengan PRD v1.0
23. Matriks keterlacakan
24. Lampiran (A: label COCO, B: berkas konfigurasi, C: kode referensi, D: langkah memulai dari nol, E: glosarium)
25. Paket kerja per Sprint untuk agen pengodean

> Penomoran bab 1 sampai 17 sama dengan PRD v1.0 karena Bagian 2 dan Bagian 3 merujuknya; bab 18 sampai 25 adalah tambahan.

---

## 1. Ringkasan produk

### 1.1 Latar belakang

Mahasiswa tunanetra sulit mengetahui objek di sekitarnya karena tongkat putih hanya mendeteksi rintangan dekat dan tidak menjelaskan jenis objek. Mahasiswa tunarungu sulit mengikuti perkuliahan dan diskusi lisan, terlebih saat beberapa orang berbicara bergantian dan sulit diketahui siapa yang sedang berbicara. Solusi yang ada sering membutuhkan perangkat khusus atau pendamping, dan umumnya hanya melayani satu kelompok pengguna.

### 1.2 Visi

AksesKu adalah situs web yang dibuka lewat ponsel tanpa perangkat tambahan khusus, dengan dua mode:

- **Mode Tunanetra.** Kamera mengenali objek di sekitar, lalu menyampaikan jenis, posisi (kiri, tengah, kanan), dan perkiraan jarak (dekat, sedang, jauh) lewat suara bahasa Indonesia. Objek berbahaya didahulukan dengan peringatan yang lebih tegas.
- **Mode Tunarungu.** Mikrofon mengubah percakapan menjadi teks lengkap dengan label pembicara, disertai getaran saat nama pengguna disebut atau ada peringatan penting.

AksesKu adalah alat bantu, bukan pengganti tongkat atau pendamping.

### 1.3 Tujuan produk dan ukuran keberhasilan

| Kode | Tujuan | Ukuran keberhasilan |
|---|---|---|
| G1 | Mode Tunanetra menyampaikan jenis, posisi, dan perkiraan jarak objek lewat suara | Tunda rata-rata kurang dari 1 detik (target, dibuktikan saat pengujian, NF-01) |
| G2 | Mode Tunarungu menampilkan percakapan sebagai teks dengan label pembicara | Tunda rata-rata kurang dari 5 detik (target, NF-02); akurasi transkripsi (WER) dilaporkan (NF-04) |
| G3 | Pengguna cukup mendaftar sekali, tanpa login ulang | Tidak ada layar login pada kunjungan berikutnya selama sesi di peramban masih ada |
| G4 | Seluruh antarmuka dapat dipakai dengan pembaca layar | Semua alur inti lolos uji TalkBack dan VoiceOver (NF-08) |
| G5 | Gratis atau berbiaya minimum untuk 10 sampai 30 pengguna | Tanpa API berbayar pihak ketiga; model AI dijalankan sendiri (NF-19) |

### 1.4 Bukan tujuan

- Pengenalan wajah (risiko privasi tinggi karena data biometrik orang lain).
- Navigasi GPS atau petunjuk rute.
- Menggantikan tongkat putih atau pendamping.
- Pembuatan perangkat keras khusus.
- Melatih model dari nol, kecuali pada fitur opsional yang membutuhkan dataset tambahan (TN-18, TN-19).
- Ketersediaan 24 jam (keputusan 6, bagian 17): aplikasi cukup aktif saat dipakai, saat pengujian, UAT, dan penilaian.

### 1.5 Asumsi dan batasan

Batasan (sama dengan Tabel 2.9 Bagian 2, bersumber dari Tabel 1.3 Bagian 1):

| No | Batasan | Dampak | Penanganan pada produk |
|---|---|---|---|
| 1 | Alat bantu, bukan pengganti | Pengguna tidak boleh bergantung sepenuhnya pada sistem | Diposisikan sebagai pelengkap tongkat atau pendamping; pernyataan ini ditampilkan saat daftar |
| 2 | Kondisi lingkungan | Akurasi turun saat gelap, goyang, atau objek terhalang | Ambang keyakinan (TN-07), peringatan kondisi kamera (TN-13), pengukuran akurasi per kelas (NF-06) |
| 3 | Cakupan objek | Sekitar 80 objek umum (COCO); objek lokal tidak dikenali | Pelatihan tambahan sebagai fitur opsional (TN-19) |
| 4 | Jarak perkiraan | Hanya kategori dekat, sedang, jauh | Disampaikan sebagai perkiraan, bukan meter (TN-03) |
| 5 | Kecepatan dan sumber daya | Bergantung pada server dan koneksi internet | Target tunda diuji (NF-01, NF-02); mode hemat baterai (TN-14) dan mode offline (TN-17) dikaji lanjut |
| 6 | Antarmuka suara | Risiko kebanjiran informasi | Filter pengulangan (TN-06), prioritas bahaya (TN-04), pengaturan suara (PL-04), kejelasan suara (NF-10) |
| 7 | Mode Tunarungu | Kebisingan dan suara tumpang tindih mengganggu hasil | Label umum untuk pembicara tak terdaftar (TR-02) |
| 8 | Privasi data | Data suara bersifat pribadi | Persetujuan pembicara (TR-04), hapus data (PL-04, PL-05), tanpa pengenalan wajah, aturan penyimpanan (NF-11, NF-12) |
| 9 | Akses dan sumber daya | Butuh ponsel dan internet; tim dan waktu terbatas | Platform web (NF-17), kapasitas 10 sampai 30 pengguna (NF-18), biaya minimum (NF-19), prioritas lewat backlog |

Asumsi:

1. Pengguna memiliki ponsel berkamera dan bermikrofon, peramban modern, dan koneksi internet yang memadai.
2. Pengguna memberikan izin akses kamera dan mikrofon pada peramban.
3. Model pre-trained (YOLO, Whisper, pyannote) dapat dipakai tanpa pelatihan dari awal.
4. Profil suara pembicara hanya disimpan setelah ada persetujuan.
5. Daftar fitur merupakan rekomendasi awal yang dapat disesuaikan tim bersama Product Owner selama Scrum berjalan.
6. Server AI berjalan di laptop tim, sehingga laptop harus menyala, tersambung listrik, dan terhubung internet selama aplikasi dipakai.
7. Pengguna sekitar 10 sampai 30 orang dan tidak semuanya aktif bersamaan.

### 1.6 Dasar regulasi dan konteks kampus

Ringkasan dari Bagian 1 subbab 1.2.2 dan 1.2.3 (tidak ada dasar baru). Dasar ini menjelaskan mengapa aksesibilitas, persetujuan data, dan pelibatan ULD/PLD menjadi syarat produk.

| Dasar | Isi yang relevan bagi AksesKu |
|---|---|
| Undang-Undang Nomor 8 Tahun 2016 tentang Penyandang Disabilitas | Akomodasi yang layak dalam pendidikan (Pasal 5); media komunikasi dan informasi yang mudah diakses (Pasal 24); penyampaian informasi publik yang terjangkau dan terpahami sesuai ragam disabilitas (Pasal 124) |
| Convention on the Rights of Persons with Disabilities (UU Nomor 19 Tahun 2011) | Aksesibilitas informasi, komunikasi, dan TIK yang setara (Pasal 9); pendidikan tinggi inklusif dengan reasonable accommodation (Pasal 24) |
| Permendikbudristek Nomor 48 Tahun 2023 | Perguruan tinggi wajib menyediakan Akomodasi yang Layak (AYL) dan membentuk Unit Layanan Disabilitas (ULD) |
| Keputusan Rektor UNJ Nomor 1638/UN39/HK.02/2025 (Pedoman Kampus Ramah Disabilitas Edisi I UNJ 2025) | Fasilitas ramah disabilitas, pendampingan akademik, dan teknologi asistif di UNJ |
| Peta Jalan Program Kerja 2023 sampai 2027 pusat layanan disabilitas UNJ | 9 tantangan pembelajaran inklusif; penguatan ULD, PLD, dan jaringan Tim Relawan Disabilitas (Redis); platform web mobile yang memenuhi prinsip Universal Design for Learning |

Konsekuensi bagi produk: WCAG 2.2 AA (NF-07), antarmuka web tanpa perangkat khusus (NF-17, NF-19), persetujuan dan penghapusan data suara (NF-12), dan UAT lewat ULD/PLD UNJ (NFR-02).

---

## 2. Pengguna sasaran dan prinsip desain

### 2.1 Persona

| Persona | Konteks | Kebutuhan utama | Kendala yang harus diperhatikan |
|---|---|---|---|
| Mahasiswa tunanetra | Berjalan di kampus, ponsel dipegang di depan dada | Tahu ada objek apa, di mana, seberapa dekat, tanpa kebanjiran suara | Tidak bergantung pada layar; memakai TalkBack atau VoiceOver; sering di tempat bising |
| Mahasiswa tunarungu | Kuliah dan diskusi kelompok | Membaca ucapan dosen dan teman sebagai teks, tahu siapa yang berbicara | Teks harus mudah dibaca dan cepat muncul; butuh isyarat getar |
| Pendamping, teman, atau dosen | Berbicara dengan pengguna tunarungu | Mendaftarkan suara dengan persetujuan yang jelas | Suara adalah data pribadi; harus bisa dihapus kapan saja |
| Tim pengembang dan penguji | Mengoperasikan server AI di laptop | Memantau server, mengubah alamat server, mengukur tunda | Server hanya aktif bila laptop menyala |
| Dosen pengampu | Pemangku kepentingan, bukan pengguna sistem; menilai hasil dan hadir pada Sprint Review | Melihat increment berjalan dan umpan balik terhadap Product Backlog | Hanya melihat demo bila server laptop sedang menyala |
| ULD dan PLD UNJ | Pemangku kepentingan; mempertemukan tim dengan mahasiswa tunanetra dan tunarungu untuk UAT | Jadwal dan skenario UAT yang jelas, privasi peserta terjaga | Ketersediaan pengguna sasaran terbatas (risiko jadwal UAT, 15.2) |

### 2.2 Prinsip desain (berlaku untuk semua halaman)

1. **Suara dulu untuk tunanetra, teks dulu untuk tunarungu.** Setiap informasi penting di Mode Tunanetra harus sampai lewat suara; di Mode Tunarungu lewat teks dan getaran, tanpa bergantung pada suara.
2. **Satu tujuan per layar.** Tombol besar dan sedikit. Beranda hanya memuat tiga tombol utama.
3. **Tidak ada layar kosong.** Setiap kondisi (memuat, gagal, server mati, izin ditolak) punya pesan yang jelas, dibacakan, dan menyediakan langkah berikutnya.
4. **Warna bukan satu-satunya penanda.** Label pembicara selalu memakai teks dan ikon, bukan hanya warna.
5. **Privasi sebagai bawaan.** Audio mentah tidak pernah disimpan; hanya teks dan voiceprint (ciri suara).
6. **Jujur tentang ketidakpastian.** Jarak adalah perkiraan; hasil AI bisa salah; sistem menyampaikan "Gambar kurang jelas" daripada menebak.

---

## 3. Ruang lingkup, prioritas, dan rilis

Seluruh prioritas adalah rekomendasi dan dapat berubah lewat Product Backlog saat Scrum berjalan. Tabel ini sama dengan Tabel 3.5 sampai 3.9 Bagian 2. Kolom Sprint mengikuti Tabel 3.9 (rencana Sprint).

### 3.1 Mode Tunanetra (TN)

| ID | Fitur | Prioritas | Rilis | Sprint | SP | Assignee |
|---|---|---|---|---|---|---|
| TN-01 | Deteksi objek sekitar real-time dengan YOLO pre-trained | Inti | 1 | 1 | 8 | Tim AI dan Frontend |
| TN-02 | Posisi objek: kiri, tengah, kanan | Inti | 1 | 1 | 3 | Tim AI |
| TN-03 | Perkiraan jarak: dekat, sedang, jauh | Inti | 1 | 1 | 5 | Tim AI |
| TN-04 | Peringatan prioritas bahaya (awalan "Awas") | Inti | 1 | 2 | 3 | Tim AI |
| TN-05 | Suara bahasa Indonesia (text-to-speech), kecepatan dan volume dapat diatur | Inti | 1 | 1 | 3 | Tim Frontend |
| TN-06 | Filter pengulangan | Inti | 1 | 2 | 5 | Tim AI |
| TN-07 | Ambang keyakinan (di bawah 50% tidak dibacakan) | Inti | 1 | 2 | 3 | Tim AI |
| TN-08 | Antarmuka aksesibel: tombol besar, kontras tinggi, kompatibel pembaca layar, perintah suara "mulai" dan "berhenti" | Inti | 1 | 2 | 5 | Tim Frontend |
| TN-20 | Transkrip tunanetra: riwayat kalimat yang dibacakan sistem | Inti | 1 | 2 | 3 | Tim Frontend dan Backend |
| TN-09 | Cari objek tertentu | Lanjutan | 2 | 3 | 5 | Tim AI dan Frontend |
| TN-10 | Baca teks lewat kamera (OCR) | Lanjutan | 2 | 3 | 5 | Tim AI |
| TN-11 | Ringkasan sekitar sesuai permintaan | Lanjutan | 2 | 3 | 5 | Tim AI |
| TN-12 | Getaran pendamping peringatan bahaya | Lanjutan | 2 | 3 | 5 | Tim Frontend |
| TN-13 | Peringatan kondisi kamera (gelap, buram, tertutup) | Lanjutan | 2 | 4 | 3 | Tim AI |
| TN-14 | Mode hemat baterai dan data | Lanjutan | 2 | 4 | 3 | Tim Frontend dan AI |
| TN-15 | Umpan balik deteksi salah | Lanjutan | 2 | 4 | 2 | Tim Frontend dan Backend |
| TN-16 | Tombol darurat (bagikan lokasi ke kontak darurat) | Opsional | 3 | 5 | 3 | Tim Frontend |
| TN-17 | Mode offline (model di peramban) | Opsional | 3 | 5 | 8 | Tim AI |
| TN-18 | Pengenalan uang kertas Rupiah | Opsional | 3 | 5 | 5 | Tim AI |
| TN-19 | Objek lokal khusus (tangga, lubang, selokan, angkot) | Opsional | 3 | 5 | 8 | Tim AI |

### 3.2 Mode Tunarungu (TR)

| ID | Fitur | Prioritas | Rilis | Sprint | SP | Assignee |
|---|---|---|---|---|---|---|
| TR-01 | Transkripsi ucapan menjadi teks bahasa Indonesia (Whisper) | Inti | 1 | 1 | 13 | Tim AI dan Backend |
| TR-02 | Pemisahan pembicara (pyannote) dengan label umum Pembicara 1, Pembicara 2 | Inti | 1 | 2 | 8 | Tim AI |
| TR-03 | Tampilan teks aksesibel: huruf besar, kontras tinggi, warna berbeda per pembicara | Inti | 1 | 2 | 3 | Tim Frontend |
| TR-07 | Simpan transkrip sebagai riwayat dan tampilkan di halaman riwayat | Inti | 1 | 2 | 3 | Tim Frontend dan Backend |
| TR-04 | Daftar pembicara bernama: persetujuan dan sampel suara 10 sampai 30 detik | Lanjutan | 2 | 3 | 5 | Tim AI dan Frontend |
| TR-05 | Pencocokan voiceprint dan label nama, misalnya "Pak Bambang" | Lanjutan | 2 | 3 | 5 | Tim AI |
| TR-06 | Getaran dan sorotan saat nama pengguna disebut atau ada peringatan penting | Lanjutan | 2 | 4 | 3 | Tim Frontend dan AI |
| TR-08 | Salin atau ekspor transkrip | Opsional | 3 | 5 | 2 | Tim Frontend |

### 3.3 Platform bersama (PL)

| ID | Fitur | Prioritas | Rilis | Sprint | SP | Assignee |
|---|---|---|---|---|---|---|
| PL-01 | Daftar sekali tanpa login (akun anonim) | Inti | 1 | 1 | 3 | Tim Frontend dan Backend |
| PL-02 | Pengecekan sesi perangkat; Beranda pilih mode, bisa langsung membuka mode terakhir | Inti | 1 | 1 | 2 | Tim Frontend |
| PL-03 | Profil | Inti | 1 | 1 | 3 | Tim Frontend |
| PL-04 | Pengaturan: suara, getaran, privasi, hapus seluruh data | Inti | 1 | 1 | 3 | Tim Frontend dan Backend |
| PL-06 | Status server: menyiapkan, siap, penuh, tidak tersedia (tampil dan dibacakan) | Inti | 1 | 1 | 3 | Tim Frontend dan AI |
| PL-05 | Riwayat data suara dan hapus data | Lanjutan | 2 | 3 | 3 | Tim Frontend dan Backend |
| PL-07 | Kode pemulihan akun saat ganti ponsel | Opsional | 3 | 5 | 5 | Tim Backend |

### 3.4 Item teknis, spike, dan pengujian nonfungsional

| ID | Jenis | Deskripsi | Prioritas | Sprint | SP | Assignee |
|---|---|---|---|---|---|---|
| EN-01 | Technical Enabler | Deploy kerangka aplikasi kosong ke staging atau production sejak awal | Inti | 1 | 2 | Tim DevOps dan Frontend |
| EN-02 | Technical Enabler | Migrasi skema Supabase dan kebijakan RLS | Inti | 1 | 5 | Tim Backend |
| EN-03 | Technical Enabler | Batas sesi aktif (session limit) | Inti | 1 | 3 | Tim Backend |
| EN-04 | Technical Enabler | Pipeline Continuous Integration (CI) | Inti | 1 | 3 | Tim DevOps |
| SP-01 | Spike | Benchmark performa dan akurasi Whisper + pyannote | Inti | 1 | 8 | Tim AI |
| SP-02 | Spike | Uji perilaku dan keterbatasan Vibration API di iOS atau Safari | Lanjutan | 2 | 3 | Tim Frontend |
| NFR-01 | Nonfunctional | Pengujian aksesibilitas dengan pembaca layar (TalkBack, VoiceOver) | Inti | 4 | 3 | Tim Frontend dan QA |
| NFR-02 | Nonfunctional | User Acceptance Testing dan wawancara bersama pengguna target | Inti | 4 dan 5 | 5 | Seluruh Tim |

Ringkasan: 35 kebutuhan fungsional (PL 7, TN 20, TR 8) + 8 item teknis dan pengujian = **43 item, 186 Story Point**. Rilis 1 memuat 18 kebutuhan Inti, Rilis 2 memuat 11 kebutuhan Lanjutan, Rilis 3 memuat 6 kebutuhan Opsional.

> **Catatan NFR-02.** Tabel 3.9 Bagian 2 menempatkan UAT pada Sprint 4 untuk memvalidasi Rilis 1, sedangkan Tabel 3.8 dan 3.10 menempatkan NFR-02 pada Sprint 5. Kedua sumber dipertahankan: UAT dilaksanakan dalam **dua putaran**. Putaran 1 (Sprint 4) memvalidasi Rilis 1; putaran 2 (Sprint 5) menuntaskan NFR-02 untuk Rilis 2 dan 3 dan menutup catatan masukan.

---

## 4. Alur pengguna

### 4.1 Pertama kali membuka (daftar sekali, tanpa login)

1. Pengguna membuka AksesKu di peramban ponsel.
2. Web mengecek sesi akun anonim yang tersimpan di peramban.
3. Belum ada sesi: pengguna diarahkan ke halaman Daftar. Isi halaman dibacakan lewat suara dan dapat dioperasikan dengan pembaca layar.
4. Pengguna mengisi nama, memilih mode utama (tunanetra atau tunarungu), lalu membaca dan menyetujui pernyataan privasi.
5. Web membuat akun anonim di Supabase dan menyimpan profil.
6. Pengguna masuk ke Beranda.

### 4.2 Pengguna lama (tidak ada login)

1. Web menemukan sesi yang tersimpan, lalu langsung membuka Beranda atau mode terakhir yang dipakai.
2. Bersamaan itu, Beranda mengirim permintaan ringan (GET /health) ke server AI untuk memastikan server siap.
3. Status server dibacakan: "Sedang menyiapkan", lalu "Siap digunakan".

Catatan: akun anonim tidak dapat diakses lagi jika pengguna menghapus data peramban atau berganti perangkat. Kode pemulihan (PL-07) tersedia sebagai fitur opsional Rilis 3.

```mermaid
flowchart TD
  A(["Pengguna membuka AksesKu"]) --> B{"Sesi akun anonim dan profil ada?"}
  B -- "Tidak" --> C["/daftar: isi nama, pilih mode utama, setujui privasi"]
  C --> D["signInAnonymously lalu simpan profil dan consent_at"]
  D --> E["/beranda"]
  B -- "Ya" --> E
  E --> F["useWarmup: GET /health"]
  F --> G{"Status server"}
  G -- "loading" --> H["Tampil dan dibacakan: Sedang menyiapkan, mohon tunggu"]
  G -- "ready" --> I["Tampil dan dibacakan: Siap digunakan"]
  G -- "penuh" --> J["Tampil dan dibacakan: Server sedang penuh, coba lagi sebentar"]
  G -- "gagal" --> K["Tampil dan dibacakan: Server tidak tersedia, tombol Coba lagi"]
  H --> F
  J --> F
  K --> F
  I --> L{"Pilih mode"}
  L -- "Tunanetra" --> M["/tunanetra"]
  L -- "Tunarungu" --> N["/tunarungu"]
  L -- "Riwayat dan profil" --> O["/riwayat, /profil, /pengaturan"]
```

### 4.3 Mode Tunanetra

1. Pengguna menekan tombol besar atau mengucapkan "mulai". Peramban meminta izin kamera.
2. Kamera mengambil 2 sampai 5 frame per detik, resolusi diperkecil, dikirim ke server lewat WebSocket.
3. YOLO mendeteksi objek; keyakinan di bawah ambang diabaikan.
4. Logika program menentukan posisi dan perkiraan jarak, lalu mengurutkan objek berbahaya lebih dulu.
5. Server menyusun kalimat bahasa Indonesia, misalnya "Awas, ada motor di kiri, dekat."
6. Peramban membacakan kalimat lewat text-to-speech. Objek yang sama tidak diulang sampai posisi atau jaraknya berubah.
7. Setiap kalimat disimpan sebagai transkrip tunanetra.

```mermaid
flowchart TD
  S(["Pengguna menekan Mulai atau mengucapkan mulai"]) --> P{"Izin kamera diberikan?"}
  P -- "Tidak" --> PX["Penjelasan cara mengaktifkan izin, dibacakan"]
  P -- "Ya" --> W["Buka WebSocket /ws/tunanetra, kirim auth lalu start"]
  W --> R{"Balasan server"}
  R -- "busy" --> BX["Dibacakan: Server sedang penuh, coba lagi sebentar"]
  R -- "error" --> EX["Pesan galat dibacakan, sambung ulang bertahap"]
  R -- "ready" --> L["Kamera 2 sampai 5 fps, JPEG diperkecil, kirim frame"]
  L --> Y["Server: buang frame lama, YOLO mendeteksi objek"]
  Y --> T{"Keyakinan lebih dari atau sama dengan 50%?"}
  T -- "Tidak" --> U["Objek dibuang; bila mayoritas meragukan kirim notice Gambar kurang jelas"]
  T -- "Ya" --> PJ["Hitung posisi dan jarak"]
  PJ --> BH["Tandai bahaya dan urutkan"]
  BH --> FL{"Baru, atau posisi atau jarak berubah?"}
  FL -- "Tidak" --> L
  FL -- "Ya" --> K["Susun kalimat bahasa Indonesia"]
  K --> SV["Simpan ke detection_logs"]
  K --> D["Kirim detections ke peramban"]
  D --> TTS["Web Speech Synthesis membacakan, bahaya memotong antrean"]
  TTS --> L
  L --> ST{"Pengguna Berhenti?"}
  ST -- "Ya" --> E["Kirim stop, tutup sesi, isi ended_at"]
```

### 4.4 Mode Tunarungu

1. (Lanjutan, Rilis 2) Pembicara terdaftar mendaftarkan nama, menyetujui, dan merekam sampel suara 10 sampai 30 detik. Yang disimpan hanya voiceprint (ciri suara), bukan rekaman.
2. Pengguna menekan mulai. Mikrofon merekam, audio dipotong tiap 2 sampai 5 detik dan dikirim ke server.
3. Whisper mengubah suara menjadi teks; pyannote memisahkan pembicara.
4. Pembicara terdaftar diberi nama; yang belum terdaftar diberi label "Pembicara 2" dan seterusnya.
5. Teks tampil dengan label pembicara. Ponsel bergetar bila nama pengguna disebut atau ada peringatan penting.
6. Transkrip disimpan sebagai riwayat. Yang disimpan hanya teksnya, bukan audionya.

```mermaid
flowchart TD
  S(["Pengguna menekan Mulai"]) --> P{"Izin mikrofon diberikan?"}
  P -- "Tidak" --> PX["Penjelasan cara mengaktifkan izin"]
  P -- "Ya" --> W["Buka WebSocket /ws/tunarungu, kirim auth lalu start"]
  W --> R{"Balasan server"}
  R -- "busy atau error" --> BX["Pesan tampil dan dibacakan"]
  R -- "ready" --> A["Mikrofon, potong audio 2 sampai 5 detik, kirim audio"]
  A --> V["3.1 Verifikasi dan terima potongan"]
  V --> WH["3.2 Whisper: audio menjadi teks"]
  V --> PY["3.3 pyannote: pisahkan pembicara"]
  PY --> VP["3.4 Cocokkan voiceprint terdaftar"]
  WH --> G["3.6 Gabungkan teks dan label pembicara"]
  VP --> G
  G --> N{"3.5 Teks memuat nama pengguna?"}
  N -- "Ya" --> UC["user_called = true, getaran dan sorotan"]
  N -- "Tidak" --> OUT
  UC --> OUT["Kirim transcript, simpan transcript_lines, buang audio"]
  OUT --> A
```

### 4.5 Kondisi khusus

| Kondisi | Perilaku yang diharapkan |
|---|---|
| Server sedang menyiapkan | Pesan "Sedang menyiapkan, mohon tunggu" tampil dan dibacakan; tombol mulai menunggu |
| Server penuh (batas sesi aktif tercapai) | Pesan "Server sedang penuh, coba lagi sebentar" tampil dan dibacakan |
| Server tidak tersedia (laptop mati atau tunnel putus) | Pesan jelas dan tombol Coba lagi; tidak ada layar kosong |
| Gambar kurang jelas | "Gambar kurang jelas" dibacakan; pesan kondisi kamera lebih rinci pada rilis lanjutan (TN-13) |
| Izin kamera atau mikrofon ditolak | Penjelasan cara mengaktifkan izin, dibacakan |
| Koneksi WebSocket putus saat sesi | Pesan "Koneksi terputus, mencoba menyambung lagi" dibacakan; sambung ulang bertahap; sesi dilanjutkan sebagai sesi baru |
| Sesi anonim hilang (data peramban dihapus) | Dianggap pengguna baru: diarahkan ke /daftar |

---

## 5. Sitemap dan spesifikasi halaman

### 5.1 Pohon halaman

```text
AksesKu
├── /                       Cek sesi perangkat (tanpa tampilan)
│   ├── /daftar             (belum terdaftar) Daftar sekali
│   └── /beranda            (sudah terdaftar) Pilih mode
├── Mode Tunanetra
│   ├── /tunanetra          Kamera deteksi
│   └── /tunanetra/transkrip  Transkrip tunanetra
├── Mode Tunarungu
│   ├── /tunarungu          Transkrip langsung
│   └── /tunarungu/pembicara  Daftar pembicara
└── Riwayat dan profil
    ├── /riwayat/suara      Riwayat data suara
    ├── /riwayat/transkrip  Riwayat transkrip
    ├── /profil             Profil saya
    └── /pengaturan         Pengaturan
```

### 5.2 Daftar halaman

| Path | Halaman | Mode | Data (Supabase) | Kebutuhan |
|---|---|---|---|---|
| / | Pengecekan sesi | Semua | Sesi auth | PL-02 |
| /daftar | Daftar | Semua | profiles, settings | PL-01 |
| /beranda | Beranda | Semua | profiles, app_config | PL-02, PL-06 |
| /tunanetra | Kamera deteksi | Tunanetra | transcripts, detection_logs | TN-01 sampai TN-08, TN-09 sampai TN-15 |
| /tunanetra/transkrip | Transkrip tunanetra | Tunanetra | transcripts, detection_logs | TN-20, TN-15 |
| /tunarungu | Transkrip langsung | Tunarungu | transcripts, transcript_lines | TR-01, TR-02, TR-03, TR-06, TR-08 |
| /tunarungu/pembicara | Daftar pembicara | Tunarungu | speakers | TR-04, TR-05 |
| /riwayat/suara | Riwayat data suara | Semua | speakers | PL-05 |
| /riwayat/transkrip | Riwayat transkrip | Semua | transcripts, transcript_lines, detection_logs | TR-07, TN-20 |
| /profil | Profil saya | Semua | profiles | PL-03 |
| /pengaturan | Pengaturan | Semua | settings | PL-04 |

```mermaid
flowchart LR
  ROOT["/ cek sesi"] --> DAFTAR["/daftar"]
  ROOT --> BERANDA["/beranda"]
  DAFTAR --> BERANDA
  BERANDA --> TN["/tunanetra"]
  BERANDA --> TR["/tunarungu"]
  BERANDA --> RP["Riwayat dan profil"]
  TN --> TNT["/tunanetra/transkrip"]
  TR --> TRP["/tunarungu/pembicara"]
  RP --> RS["/riwayat/suara"]
  RP --> RT["/riwayat/transkrip"]
  RP --> PR["/profil"]
  RP --> PG["/pengaturan"]
```

### 5.3 Aturan navigasi (berlaku untuk semua halaman)

- Beranda adalah titik pusat; dari halaman mana pun ada **satu tombol besar kembali ke Beranda**.
- Setiap halaman punya **satu heading utama (h1)** dan urutan fokus yang logis agar pembaca layar membacanya berurutan.
- Hasil yang berubah cepat (kalimat deteksi, teks transkrip, status server) memakai area `aria-live` agar dibacakan pembaca layar tanpa memindahkan fokus.
- **Tidak ada halaman login.** Satu-satunya pintu masuk khusus adalah /daftar, yang hanya muncul jika sesi belum ada.
- **Penjaga sesi** [Keputusan implementasi]: semua halaman selain /daftar memeriksa sesi dan profil lewat hook `useRequireSession`. Bila tidak ada, arahkan ke /daftar. Bila /daftar dibuka padahal sesi dan profil sudah ada, arahkan ke /beranda.

### 5.4 Spesifikasi per halaman

#### 5.4.1 `/` Pengecekan sesi (PL-02)

- Tanpa tampilan selain teks "Memeriksa sesi" (untuk pembaca layar) dengan `role="status"`.
- Memanggil `supabase.auth.getSession()` lalu membaca `profiles` milik pengguna.
- Sesi valid dan profil ada: ganti rute ke /beranda (mode terakhir ditawarkan sebagai tombol pintasan di Beranda, lihat 5.4.3). Selain itu ke /daftar.
- Galat jaringan: tampilkan pesan "Tidak dapat memeriksa sesi" dengan tombol Coba lagi.

#### 5.4.2 `/daftar` Daftar sekali (PL-01)

- Isi dibacakan otomatis saat halaman dibuka (tombol "Bacakan lagi" tersedia karena sebagian peramban menolak suara tanpa interaksi).
- Kolom: **Nama** (wajib, 1 sampai 50 karakter), **Mode utama** (radio: Tunanetra atau Tunarungu; wajib), **Persetujuan privasi** (kotak centang; wajib).
- Teks pernyataan privasi memuat: audio mentah tidak disimpan; hanya teks dan voiceprint; suara pembicara hanya disimpan atas persetujuan; semua data dapat dihapus kapan saja; AksesKu alat bantu bukan pengganti tongkat atau pendamping; perintah suara "mulai" dan "berhenti" diproses oleh layanan pengenalan suara peramban pengguna.
- Tombol "Daftar" ukuran besar. Proses: `signInAnonymously()` lalu insert `profiles` (`id`, `display_name`, `default_mode`, `last_mode = default_mode`, `consent_at = now()`); baris `settings` dibuat otomatis oleh trigger basis data (bagian 10).
- Galat (batas login anonim per IP tercapai, jaringan): pesan jelas, dibacakan, tombol Coba lagi. Jangan menyimpan setengah data: bila insert profil gagal setelah akun dibuat, tampilkan galat dan coba insert ulang saat tombol ditekan lagi.
- Setelah berhasil: pindah ke /beranda.

#### 5.4.3 `/beranda` Beranda (PL-02, PL-06)

- Satu h1 "AksesKu". Tiga tombol besar berurutan: **Mode Tunanetra**, **Mode Tunarungu**, **Riwayat dan profil**.
- Komponen `ServerStatus` (aria-live polite) menampilkan dan membacakan status server dari `useWarmup` (bagian 11.1). Tombol mode tidak dinonaktifkan saat status bukan siap, tetapi memberi tahu pengguna dengan pesan status bila ditekan; halaman mode memeriksa ulang.
- Alamat server dibaca dari `app_config` (`ai_http_url`, `ai_ws_url`) lewat `lib/config.ts`, di-cache di memori selama 60 detik dan dibaca ulang bila koneksi gagal.
- Pintasan mode terakhir [Keputusan implementasi]: bila `profiles.last_mode` terisi, tampilkan tombol tambahan "Lanjut ke mode terakhir" di urutan teratas. Tidak ada pengalihan otomatis, agar pengguna pembaca layar tidak kehilangan konteks.

#### 5.4.4 `/tunanetra` Kamera deteksi (TN-01 sampai TN-08)

- Elemen: tombol **Mulai/Berhenti** yang sangat besar (minimal tinggi 72 px, lebar penuh), pratinjau kamera (`CameraView`, `aria-hidden` karena tidak bermakna bagi pembaca layar), kalimat terakhir (aria-live assertive untuk bahaya, polite untuk lainnya), kontrol cepat kecepatan dan volume suara, tombol kembali ke Beranda.
- Perintah suara "mulai" dan "berhenti" lewat `SpeechRecognition` peramban (peningkatan progresif; tombol tetap jalur utama). Perintah hanya didengarkan saat halaman terbuka dan pengguna sudah memberi izin mikrofon.
- Saat Mulai: buka kamera, buka WebSocket, kirim `auth`, `start`; tunggu `ready`; mulai loop frame. Suara pertama harus dipicu oleh gestur pengguna (syarat iOS) dengan membacakan "Mulai mendeteksi".
- Saat Berhenti: kirim `stop`, hentikan kamera, batalkan antrean suara, bacakan "Deteksi dihentikan".
- Rilis 2: tombol **Cari objek** (TN-09), **Baca teks** (TN-10), **Ringkas sekitar** (TN-11), tombol **Tandai salah** (TN-15), pengalih **Hemat baterai** (TN-14).
- Rilis 3: tombol **Darurat** (TN-16).

#### 5.4.5 `/tunanetra/transkrip` Transkrip tunanetra (TN-20, TN-15)

- Daftar sesi Mode Tunanetra (tanggal, durasi, jumlah kalimat) dari `transcripts` dengan `mode = 'tunanetra'`. Memilih sesi menampilkan baris `detection_logs` berurutan (waktu, kalimat, penanda bahaya).
- Tombol **Tandai deteksi salah** per baris (TN-15) memperbarui `flagged_wrong = true`.
- Daftar adalah `<ul>`/`<ol>` semantik; baris bahaya diberi teks "Bahaya" (bukan hanya warna).

#### 5.4.6 `/tunarungu` Transkrip langsung (TR-01, TR-02, TR-03, TR-06)

- Tombol **Mulai/Berhenti** besar, area transkrip (`role="log"`, aria-live polite), pengatur ukuran huruf (`font_scale`), tombol kembali ke Beranda.
- Setiap baris: ikon dan teks label pembicara ("Pembicara 1" atau nama terdaftar), warna per pembicara (palet bagian 19.2), teks ucapan, waktu relatif. Teks terbaru tidak menghilang saat layar bergulir: bila pengguna menggulir ke atas, hentikan auto-scroll dan tampilkan tombol "Ke teks terbaru".
- Bila `user_called = true`: getar (jika diaktifkan di pengaturan) dan sorot baris dengan bingkai tebal serta teks "Nama Anda disebut".
- Rilis 3: tombol **Salin** dan **Unduh** transkrip sesi aktif (TR-08).

#### 5.4.7 `/tunarungu/pembicara` Daftar pembicara (TR-04, TR-05; Rilis 2)

- Daftar pembicara terdaftar (nama, tanggal). Tombol **Tambah pembicara**: isi nama, kotak persetujuan pembicara ("Saya menyetujui suara saya diolah menjadi ciri suara untuk mengenali nama saya. Rekaman tidak disimpan."), lalu **Rekam sampel** 10 sampai 30 detik dengan penghitung waktu dan petunjuk bacaan.
- Setelah rekaman selesai, sampel dikirim ke server untuk diubah menjadi voiceprint (bagian 11.4) lalu dibuang; pengguna diberi konfirmasi.
- Tombol **Hapus** per pembicara dengan konfirmasi.

#### 5.4.8 `/riwayat/suara` Riwayat data suara (PL-05; Rilis 2)

- Daftar pembicara terdaftar dengan tanggal pendaftaran. Hapus satu atau hapus semua (dengan dialog konfirmasi yang dibacakan). Menghapus pembicara menghapus voiceprint-nya secara permanen.

#### 5.4.9 `/riwayat/transkrip` Riwayat transkrip (TR-07, TN-20)

- Daftar sesi kedua mode dengan filter mode (Semua, Tunanetra, Tunarungu). Buka sesi untuk membaca isinya; hapus sesi (cascade ke baris turunan).

#### 5.4.10 `/profil` Profil saya (PL-03)

- Menampilkan dan mengubah **nama** dan **mode utama**; ringkasan data tersimpan (jumlah sesi, jumlah pembicara). Perubahan tersimpan ke `profiles` dan langsung memengaruhi tampilan.

#### 5.4.11 `/pengaturan` Pengaturan (PL-04)

- **Kecepatan suara** (0,5 sampai 2,0; baku 1,0) dan **volume suara** (0 sampai 1; baku 1,0) dengan tombol **Uji suara**.
- **Getaran** (aktif atau tidak); bila peramban tidak mendukung, tampilkan keterangan dan nonaktifkan (lihat SP-02, R-01).
- **Ukuran huruf transkrip** (`font_scale`, 1,0 sampai 2,0; baku 1,25).
- **Hapus seluruh data**: dialog konfirmasi dua langkah; menghapus profil beserta seluruh data turunan lalu keluar dari sesi dan kembali ke /daftar.

---

## 6. Kebutuhan fungsional (35 butir)

Setiap kebutuhan memiliki kriteria penerimaan (KP) yang dapat diuji. Kriteria inti mengikuti Tabel 2.4 sampai 2.6 dan Tabel 3.5 sampai 3.7 Bagian 2; angka bertanda **[Usulan]** adalah nilai awal yang dikalibrasi lewat SP-01 dan pengujian.

### 6.1 Platform (PL)

| ID | Kebutuhan | Kriteria penerimaan |
|---|---|---|
| PL-01 | Pendaftaran sekali (akun anonim) | Setelah nama (1 sampai 50 karakter) diisi, mode utama dipilih, dan privasi disetujui, akun anonim serta baris `profiles` (dengan `consent_at`) dan `settings` tersimpan; tombol Daftar menolak data yang belum lengkap dengan pesan yang dibacakan; kunjungan berikutnya tidak menampilkan layar login |
| PL-02 | Pengecekan sesi perangkat | Sesi dan profil valid menuju /beranda; tidak valid menuju /daftar; keputusan arah muncul kurang dari 2 detik pada koneksi normal [Usulan]; Beranda menawarkan pintasan ke mode terakhir |
| PL-03 | Profil | Nama dan mode utama dapat dilihat dan diubah; perubahan tersimpan dan terlihat setelah muat ulang; nama kosong ditolak |
| PL-04 | Pengaturan aksesibilitas dan privasi | Kecepatan dan volume suara, getaran, ukuran huruf, dan hapus seluruh data berfungsi; perubahan berlaku segera tanpa muat ulang dan tersimpan di `settings`; hapus data setelah konfirmasi menghilangkan baris `profiles` dan seluruh turunannya |
| PL-05 | Riwayat data suara dan pembersihan | Daftar pembicara terdaftar tampil; hapus satu atau semua menghapus baris `speakers` beserta `voiceprint` secara permanen; baris transkrip yang merujuk pembicara tetap ada dengan `speaker_id` kosong |
| PL-06 | Pengecekan status server AI | Status menyiapkan, siap, penuh, atau tidak tersedia tampil dan dibacakan setiap kali berubah; selama menyiapkan, `/health` diperiksa tiap 2 detik hingga 90 detik, lalu status tidak tersedia dengan tombol Coba lagi |
| PL-07 | Kode pemulihan akun | Kode unik dibuat dan ditampilkan sekali (dapat dibacakan dan disalin); kode disimpan sebagai hash; memasukkan kode di perangkat baru memindahkan profil dan riwayat ke akun anonim yang baru |

### 6.2 Mode Tunanetra (TN)

| ID | Kebutuhan | Kriteria penerimaan |
|---|---|---|
| TN-01 | Mengirim frame kamera dan menerima deteksi | Kamera mengirim 2 sampai 5 frame per detik (baku 3) dengan resolusi diperkecil; hasil berisi jenis objek, posisi, dan jarak; tunda rata-rata dari frame terkirim sampai kalimat mulai dibacakan kurang dari 1 detik (target, diukur 30 percobaan) |
| TN-02 | Menentukan posisi objek | Posisi dihitung dari titik tengah kotak terhadap lebar gambar: kurang dari 1/3 kiri, 1/3 sampai 2/3 tengah, lebih dari 2/3 kanan |
| TN-03 | Memperkirakan jarak | Jarak dari proporsi luas kotak terhadap luas frame: 0,20 atau lebih dekat, 0,05 sampai kurang dari 0,20 sedang, kurang dari 0,05 jauh **[Usulan]**; selalu disampaikan sebagai perkiraan, bukan meter |
| TN-04 | Mendahulukan bahaya | Kendaraan (sepeda, mobil, motor, bus, truk, kereta) pada jarak dekat atau sedang, dan objek apa pun yang dekat di jalur depan (tengah), ditandai bahaya, dibacakan lebih dulu dengan kata "Awas", dan memotong antrean suara |
| TN-05 | Membacakan hasil | Suara bahasa Indonesia (id-ID) lewat Web Speech Synthesis; kecepatan dan volume mengikuti `settings`; bila suara id-ID tidak tersedia, dipakai suara baku peramban dan pengguna diberi tahu |
| TN-06 | Filter pengulangan | Objek yang sama (label dan posisi) tidak dibacakan lagi kecuali baru muncul (tidak terlihat 3 detik atau lebih) atau jaraknya berubah kategori; posisi berubah dianggap objek baru |
| TN-07 | Ambang keyakinan | Objek dengan keyakinan di bawah 0,5 tidak dibacakan; bila pada satu frame minimal dua deteksi dan mayoritasnya meragukan, dibacakan "Gambar kurang jelas" (paling sering sekali per 10 detik) |
| TN-08 | Antarmuka aksesibel | Tombol utama tinggi minimal 72 px dan semua target sentuh minimal 48 px; kontras teks minimal 4,5:1; perintah suara "mulai" dan "berhenti" berfungsi; seluruh alur lolos TalkBack dan VoiceOver |
| TN-20 | Transkrip tunanetra | Setiap kalimat yang dibacakan tersimpan di `detection_logs` dengan waktu dan tanda bahaya; dapat dibuka per sesi di /tunanetra/transkrip |
| TN-09 | Pencarian objek spesifik | Pengguna menyebut nama objek (bahasa Indonesia, dipetakan ke label COCO, Lampiran A); sistem hanya membacakan saat objek itu ditemukan beserta arahnya, dan tetap membacakan bahaya |
| TN-10 | Pembacaan teks (OCR) | Tombol Baca teks mengirim satu frame; teks cetak yang terbaca dibacakan lewat suara; bila tidak ada teks, dibacakan "Tidak ada tulisan terbaca" |
| TN-11 | Deskripsi ringkasan lingkungan | Satu ketukan menghasilkan satu kalimat ringkasan objek utama dan situasi di depan kamera, disusun dari hasil deteksi (templat aturan, tanpa API berbayar) |
| TN-12 | Getaran pendamping | Pola getar khusus (misalnya 200, 100, 200 ms) aktif bersamaan dengan peringatan "Awas"; bila getaran tidak didukung, peringatan tetap sampai lewat suara |
| TN-13 | Deteksi kualitas kamera | Frame gelap, buram, atau tertutup terdeteksi di server dan dibacakan sebagai peringatan (kode `low_light`, `blurry`, `covered`); ambang dikalibrasi lewat uji |
| TN-14 | Mode hemat baterai dan data | Saat aktif (manual, atau otomatis bila baterai di bawah 20% dan Battery Status API tersedia) frame rate turun ke 2 fps, lebar gambar ke 320 px, dan kualitas JPEG ke 0,5; deteksi utama tetap berjalan |
| TN-15 | Umpan balik deteksi salah | Tombol cepat menandai kalimat terakhir (`flagged_wrong = true`); metadata (waktu dan objek) tersimpan; gambar tidak pernah disimpan |
| TN-16 | Tombol darurat | Satu ketukan mengambil koordinat terkini (dengan izin lokasi) dan menyiapkan pesan tautan lokasi ke kontak darurat terdaftar melalui pesan singkat atau fitur berbagi peramban |
| TN-17 | Mode deteksi offline | Model deteksi sangat ringan (ONNX Runtime Web, WebAssembly) berjalan di peramban saat server tidak dapat dijangkau; kelas objek lebih terbatas dan diberi tahu kepada pengguna |
| TN-18 | Pengenalan mata uang kertas | Nominal uang kertas Rupiah yang diarahkan ke kamera dikenali dan dibacakan; bila keyakinan rendah dibacakan "Tidak yakin"; sistem tidak menjamin keaslian uang |
| TN-19 | Deteksi objek lokal khusus | Model yang dilatih dari dataset kampus mengenali tangga, lubang atau selokan terbuka, dan angkutan umum, lalu membacakan peringatan; presisi dan recall dilaporkan per kelas (NF-06) |

### 6.3 Mode Tunarungu (TR)

| ID | Kebutuhan | Kriteria penerimaan |
|---|---|---|
| TR-01 | Transkripsi ucapan | Audio dipotong 2 sampai 5 detik (baku 3) dan dikirim; teks muncul dengan tunda rata-rata kurang dari 5 detik (target, diukur 20 percobaan); bahasa Indonesia |
| TR-02 | Pemisahan pembicara | Setiap ucapan berlabel "Pembicara n" dengan warna berbeda; pembicara yang sama mempertahankan nomor selama satu sesi; keterbatasan suara tumpang tindih dicatat pada pengujian |
| TR-03 | Tampilan teks aksesibel | Ukuran huruf dapat diatur (`font_scale`), kontras tinggi, warna dan ikon berbeda per pembicara, teks terbaru tidak menghilang saat layar bergulir |
| TR-07 | Penyimpanan riwayat transkrip | Sesi tersimpan di `transcripts` dan `transcript_lines` (teks, label, waktu) serta dapat dibuka dan dihapus dari /riwayat/transkrip; audio tidak disimpan |
| TR-04 | Pendaftaran profil pembicara | Pembicara menyetujui (`consent_at` terisi) sebelum sampel 10 sampai 30 detik direkam; sampel diolah menjadi voiceprint lalu dibuang; hanya nama dan voiceprint tersimpan |
| TR-05 | Penamaan pembicara terdaftar | Voiceprint ucapan dicocokkan dengan voiceprint terdaftar milik pengguna; bila cocok, label berganti nama terdaftar (misalnya "Pak Bambang"); bila tidak, label tetap "Pembicara n"; ambang kemiripan disetel lewat uji |
| TR-06 | Isyarat getar panggilan nama | Bila teks memuat nama pengguna (`display_name`), ponsel bergetar (jika diaktifkan) dan baris disorot; kata kunci peringatan penting (misalnya "awas", "kebakaran", "darurat") memicu hal yang sama |
| TR-08 | Salin dan ekspor transkrip | Tombol menyalin transkrip ke papan klip atau mengunduhnya sebagai berkas teks (.txt) |

### 6.4 User story (dari Tabel 3.1 sampai 3.3 Bagian 2)

Teks user story disalin dari Bagian 2 agar PRD ini memenuhi Definition of Ready nomor 1 (bagian 20.1) dan agar agen pengodean memahami tujuan tiap fitur, bukan hanya kriteria uji. Kriteria penerimaan tetap ada di tabel bagian 6.1 sampai 6.3.

**Platform**

| ID | Prioritas | User story |
|---|---|---|
| PL-01 | Inti | Sebagai pengguna baru, saya ingin mendaftar satu kali dengan mengisi nama, memilih mode utama, dan menyetujui pernyataan privasi, sehingga saya dapat memakai AksesKu tanpa login ulang dan dengan persetujuan yang jelas. |
| PL-02 | Inti | Sebagai pengguna lama, saya ingin AksesKu mengenali perangkat saya saat dibuka dan langsung membawa saya ke beranda, sehingga saya tidak perlu mendaftar atau login lagi. |
| PL-03 | Inti | Sebagai pengguna, saya ingin melihat dan mengubah nama serta mode utama saya di halaman profil, sehingga data diri saya selalu sesuai. |
| PL-04 | Inti | Sebagai pengguna, saya ingin mengatur kecepatan dan volume suara, mengaktifkan getaran, dan menghapus seluruh data saya, sehingga AksesKu nyaman dipakai dan saya memegang kendali atas data saya. |
| PL-05 | Lanjutan | Sebagai pengguna, saya ingin melihat daftar pembicara terdaftar dan menghapus profil suaranya satu per satu atau seluruhnya, sehingga data suara tidak tersimpan lebih lama dari yang diperlukan. |
| PL-06 | Inti | Sebagai pengguna, saya ingin mengetahui apakah server AI siap (menyiapkan, siap, penuh, atau tidak tersedia) melalui tampilan dan suara, sehingga saya tahu kapan dapat mulai memakai mode dan tidak bingung saat sistem belum siap. |
| PL-07 | Opsional | Sebagai pengguna, saya ingin memiliki kode pemulihan akun, sehingga data profil dan riwayat saya dapat dipindahkan saat saya berganti ponsel. |

**Mode Tunanetra**

| ID | Prioritas | User story |
|---|---|---|
| TN-01 | Inti | Sebagai mahasiswa tunanetra, saya ingin kamera ponsel mengenali objek di sekitar saya secara langsung, sehingga saya tahu apa yang ada di dekat saya tanpa harus melihat. |
| TN-02 | Inti | Sebagai mahasiswa tunanetra, saya ingin mengetahui posisi objek (kiri, tengah, atau kanan), sehingga saya tahu ke arah mana saya perlu bergerak atau menghindar. |
| TN-03 | Inti | Sebagai mahasiswa tunanetra, saya ingin mendengar perkiraan jarak objek (dekat, sedang, atau jauh), sehingga saya dapat menilai seberapa mendesak keberadaan objek itu. |
| TN-04 | Inti | Sebagai mahasiswa tunanetra, saya ingin objek berbahaya dibacakan lebih dulu dengan kata "Awas", sehingga saya dapat menghindarinya tepat waktu. |
| TN-05 | Inti | Sebagai mahasiswa tunanetra, saya ingin hasil deteksi dibacakan dalam bahasa Indonesia dengan kecepatan dan volume yang dapat saya atur, sehingga informasinya mudah saya pahami. |
| TN-06 | Inti | Sebagai mahasiswa tunanetra, saya ingin objek yang sama tidak dibacakan berulang kecuali posisi atau jaraknya berubah, sehingga saya tidak kewalahan oleh banyaknya suara. |
| TN-07 | Inti | Sebagai mahasiswa tunanetra, saya ingin hanya objek yang cukup meyakinkan yang dibacakan dan diberi tahu bila gambar kurang jelas, sehingga saya tidak menerima informasi yang menyesatkan. |
| TN-08 | Inti | Sebagai mahasiswa tunanetra, saya ingin antarmuka bertombol besar, berkontras tinggi, kompatibel dengan TalkBack/VoiceOver, dan dapat dikendalikan perintah suara "mulai" dan "berhenti", sehingga saya dapat mengoperasikan AksesKu secara mandiri. |
| TN-09 | Lanjutan | Sebagai mahasiswa tunanetra, saya ingin menyebut objek yang saya cari dan diberi tahu hanya saat objek itu ditemukan, sehingga saya mudah menemukannya di ruangan yang baru. |
| TN-10 | Lanjutan | Sebagai mahasiswa tunanetra, saya ingin tulisan cetak pada dokumen atau papan penunjuk dibacakan, sehingga saya dapat mengetahui isi tulisan, misalnya nama ruangan. |
| TN-11 | Lanjutan | Sebagai mahasiswa tunanetra, saya ingin meminta deskripsi ringkas keadaan sekitar saat saya mengetuk tombol, sehingga saya mendapat gambaran menyeluruh tanpa menunggu pembacaan satu per satu. |
| TN-12 | Lanjutan | Sebagai mahasiswa tunanetra, saya ingin getaran berpola menyertai suara peringatan bahaya, sehingga saya tetap menerima peringatan di tempat yang bising. |
| TN-13 | Lanjutan | Sebagai mahasiswa tunanetra, saya ingin diberi tahu bila kamera terlalu gelap, buram, atau tertutup, sehingga saya tahu bahwa hasil deteksi belum dapat diandalkan. |
| TN-14 | Lanjutan | Sebagai mahasiswa tunanetra, saya ingin mode hemat baterai dan data, sehingga ponsel saya tidak cepat habis daya dan kuota saya hemat. |
| TN-15 | Lanjutan | Sebagai mahasiswa tunanetra, saya ingin menandai hasil deteksi yang keliru dengan tombol cepat, sehingga kualitas deteksi dapat dievaluasi dan diperbaiki. |
| TN-16 | Opsional | Sebagai mahasiswa tunanetra, saya ingin mengirim lokasi saya ke kontak darurat dengan satu tombol, sehingga saya dapat meminta bantuan dengan cepat. |
| TN-17 | Opsional | Sebagai mahasiswa tunanetra, saya ingin mendeteksi objek tanpa koneksi internet, sehingga saya tetap terbantu di tempat yang sinyalnya lemah. |
| TN-18 | Opsional | Sebagai mahasiswa tunanetra, saya ingin mengetahui nominal uang kertas yang saya arahkan ke kamera, sehingga saya dapat bertransaksi dengan lebih yakin. |
| TN-19 | Opsional | Sebagai mahasiswa tunanetra, saya ingin rintangan khas lingkungan lokal seperti selokan terbuka, tangga, dan angkutan umum dikenali, sehingga saya terhindar dari rintangan yang tidak dikenali model umum. |
| TN-20 | Inti | Sebagai mahasiswa tunanetra, saya ingin kalimat yang telah dibacakan tersimpan sebagai riwayat per sesi, sehingga saya dapat membaca ulang informasi yang terlewat. |

**Mode Tunarungu**

| ID | Prioritas | User story |
|---|---|---|
| TR-01 | Inti | Sebagai mahasiswa tunarungu, saya ingin percakapan di sekitar saya tampil sebagai teks bahasa Indonesia secara langsung, sehingga saya dapat mengikuti perkuliahan dan diskusi. |
| TR-02 | Inti | Sebagai mahasiswa tunarungu, saya ingin setiap ucapan diberi label pembicara ("Pembicara 1", "Pembicara 2"), sehingga saya tahu kapan pembicara berganti. |
| TR-03 | Inti | Sebagai mahasiswa tunarungu, saya ingin teks tampil dengan huruf besar, kontras tinggi, dan warna berbeda untuk tiap pembicara, sehingga mudah dibaca dan dibedakan. |
| TR-04 | Lanjutan | Sebagai pembicara, saya ingin mendaftarkan nama dan merekam sampel suara 10 sampai 30 detik dengan persetujuan saya, sehingga suara saya dapat dikenali dan nama saya tampil pada transkrip. |
| TR-05 | Lanjutan | Sebagai mahasiswa tunarungu, saya ingin label anonim diganti dengan nama pembicara yang sudah terdaftar, misalnya "Pak Bambang", sehingga saya tahu persis siapa yang sedang berbicara. |
| TR-06 | Lanjutan | Sebagai mahasiswa tunarungu, saya ingin ponsel bergetar saat nama saya disebut atau ada peringatan penting, sehingga saya tidak melewatkannya. |
| TR-07 | Inti | Sebagai mahasiswa tunarungu, saya ingin transkrip setiap sesi tersimpan sebagai riwayat yang dapat dibuka kembali, sehingga saya dapat mengulang materi yang terlewat. |
| TR-08 | Opsional | Sebagai mahasiswa tunarungu, saya ingin menyalin atau mengunduh transkrip sebagai catatan, sehingga saya dapat memakainya untuk belajar di luar kelas. |


### 6.5 Spesifikasi rinci fitur Rilis 3 dan PL-07 **[Keputusan implementasi]**

Kriteria penerimaan di 6.1 sampai 6.3 tetap berlaku. Bagian ini hanya merinci cara membangunnya karena kelima fitur ini paling sedikit rinciannya di Bagian 2. Seluruh fitur Rilis 3 dikerjakan **setelah** Rilis 1 dan 2 stabil, dan boleh dipotong lebih dulu lewat Product Backlog (14.4).

**TN-16 Tombol darurat**
- Kontak darurat disimpan di `profiles.emergency_contact` (migrasi 002), diisi dan diubah di /profil (nomor ponsel; nama kontak ikut disimpan dalam teks yang sama, misalnya `Ibu|0812...`).
- Tombol **Darurat** di /tunanetra (tinggi minimal 72 px, label jelas). Satu ketukan memanggil `navigator.geolocation.getCurrentPosition` (batas waktu 8 detik, `enableHighAccuracy: true`), lalu membuka tautan `sms:<nomor>?body=<pesan>`; bila tidak didukung, memakai `navigator.share`.
- Isi pesan: `Saya butuh bantuan. Lokasi saya: https://maps.google.com/?q=<lat>,<lng>`. Ini tautan biasa, bukan API berbayar.
- **Batasan yang harus dinyatakan ke pengguna:** peramban tidak dapat mengirim SMS diam-diam; pengguna masih menekan Kirim di aplikasi pesan. Hasil dibacakan: "Lokasi siap, aplikasi pesan dibuka".
- Galat dibacakan: izin lokasi ditolak, kontak belum diisi ("Isi kontak darurat di Profil"), lokasi tidak didapat dalam 8 detik.
- Koordinat tidak disimpan di basis data.

**TN-17 Mode deteksi offline**
- Model: `yolov8n` diekspor ke ONNX (`yolo export format=onnx imgsz=320`), disajikan statis dari `web/public/models/yolov8n-320.onnx`, dijalankan dengan `onnxruntime-web` (WebAssembly). Berkas model tidak masuk repositori; diunduh lewat skrip `scripts/fetch-model.*` yang didokumentasikan di README (aturan bagian 9).
- Logika posisi, jarak, bahaya, filter, dan kalimat **dipindahkan ke TypeScript** di `web/lib/logic/` dengan perilaku sama dengan `backend/app/logic/` (nilai dari bagian 18.2). Uji Vitest memakai kasus yang sama dengan `tests/test_logic.py` agar kedua implementasi tidak berbeda.
- Pemicu: setelah 5 sambungan ulang gagal berturut-turut (bagian 11.3) atau `navigator.onLine === false`, tampil dan dibacakan "Server tidak tersedia, beralih ke mode offline dengan objek terbatas". Kembali ke server bila `/health` pulih dan pengguna menekan Mulai lagi.
- Kelas offline terbatas pada label COCO yang ada di Lampiran A. Frame diproses sekitar 1 sampai 2 fps (hemat CPU ponsel); tidak ada penyimpanan ke `detection_logs`.

**TN-18 Pengenalan uang kertas Rupiah**
- Pendekatan: *fine-tune* `yolov8n` pada tujuh kelas nominal beredar: 1.000, 2.000, 5.000, 10.000, 20.000, 50.000, 100.000. Dataset: foto sendiri dan atau dataset publik yang lisensinya diperiksa Product Owner; **belum ada dataset yang ditetapkan**, jadi pengumpulan data adalah pekerjaan pertama item ini (usulan minimal sekitar 150 gambar per kelas dari berbagai sudut dan cahaya).
- Bobot dimuat sebagai model kedua di backend (`YOLO_MONEY_WEIGHTS`), dipanggil lewat `command: "money"` (tambahan aditif pada kontrak, bagian 11.2) dan dijawab `info` (`kind: "money"`).
- Keyakinan di bawah 0,7 dibacakan "Tidak yakin, arahkan kamera lebih dekat". Tambahan wajib dibacakan pada penggunaan pertama: "Sistem tidak menjamin keaslian uang".

**TN-19 Objek lokal khusus**
- Kelas: tangga, lubang atau selokan terbuka, angkutan umum (angkot). Dataset: foto dan video koridor serta jalan kampus oleh tim, dilabel dengan alat pelabelan yang disepakati tim (usulan sekitar 200 gambar per kelas).
- Bobot hasil pelatihan dimuat lewat `YOLO_WEIGHTS` (bobot baku `yolov8n.pt` tetap cadangan). Peta nama Indonesia dan aturan bahaya (bagian 18.3) ditambah untuk kelas baru: lubang atau selokan terbuka dan tangga turun dianggap bahaya bila `dekat`.
- Presisi dan recall per kelas dilaporkan (NF-06), termasuk kasus gagal.

**TR-08 Salin dan ekspor**
- **Salin:** `navigator.clipboard.writeText(teks)`; bila gagal, pilih teks dan beri tahu pengguna. **Unduh:** berkas `.txt` UTF-8 bernama `transkrip-YYYYMMDD-HHmm.txt`.
- Format tiap baris: `[mm:ss] Pembicara 1: teks`. Berlaku untuk sesi aktif di /tunarungu dan sesi tersimpan di /riwayat/transkrip.

**PL-07 Kode pemulihan akun**
- **Membuat kode.** `POST /api/recovery/create` (header `Authorization: Bearer <token>`). Backend membuat kode acak 12 karakter dari huruf besar dan angka tanpa karakter yang mirip (tanpa `I`, `O`, `0`, `1`), mengirimnya **sekali** dalam jawaban `201 { "code": "ABCD-EFGH-JKLM" }`, dan menyimpan hanya `HMAC-SHA256(kode, RECOVERY_PEPPER)` di `recovery_codes`. Membuat kode baru menimpa kode lama. Web menampilkan kode, membacakannya per kelompok empat karakter, dan menyediakan tombol Salin.
- **Memakai kode.** Pengguna di perangkat baru mendaftar seperti biasa (akun anonim baru), lalu di /pengaturan memilih **Pulihkan akun** dan memasukkan kode. `POST /api/recovery/claim` (Bearer token akun baru) dengan isi `{ "code": "..." }`. Backend menghitung HMAC, mencari baris cocok, memanggil fungsi basis data `claim_recovery(old, new)` (bagian 10.4), lalu menghapus akun auth lama lewat Admin API.
- **Jawaban:** `200` sukses; `400` kode salah format; `404` kode tidak ditemukan atau sudah dipakai (pesan sama agar kode tidak bisa ditebak); `429` terlalu banyak percobaan (batas 5 per menit per pengguna dan per IP, di memori).
- Kode sekali pakai: baris `recovery_codes` dihapus saat klaim berhasil. Setelah klaim, web memuat ulang profil dan menampilkan "Akun dipulihkan".

---

## 7. Kebutuhan nonfungsional (19 butir)

Sama dengan Tabel 2.7 Bagian 2 (empat baris bertanda usulan: NF-04, NF-05, NF-06, NF-10). Kolom "Cara uji" menghubungkan tiap kebutuhan ke pengujian pada bagian 14.

| ID | Kategori | Kebutuhan | Ukuran terukur | Cara uji |
|---|---|---|---|---|
| NF-01 | Kinerja | Tunda Mode Tunanetra | Rata-rata kurang dari 1 detik dari frame dikirim hingga kalimat dibacakan (target), diukur pada 30 percobaan | Pengukuran stempel waktu klien dan server; System Test |
| NF-02 | Kinerja | Tunda Mode Tunarungu | Rata-rata kurang dari 5 detik dari ucapan hingga teks tampil (target), diukur pada 20 percobaan | Pengukuran stempel waktu; System Test |
| NF-03 | Kinerja | Beban kamera | 2 sampai 5 fps dengan resolusi diperkecil; frame yang menumpuk dibuang dan hanya frame terbaru diproses | Unit Test pada pembuang frame; pemantauan fps |
| NF-04 | Akurasi (usulan) | Akurasi transkripsi bahasa Indonesia | WER dilaporkan dan dibahas pada rekaman kuliah dan diskusi; acuan awal WER 10,99% atau lebih rendah (kategori Sangat Baik atau Baik dan Dapat Digunakan) | Hitung WER terhadap transkrip manual |
| NF-05 | Akurasi (usulan) | Akurasi pemisahan pembicara | DER dilaporkan beserta kasus gagal (suara tumpang tindih, lebih dari tiga pembicara), tanpa target angka tetap | Hitung DER pada rekaman diskusi |
| NF-06 | Akurasi (usulan) | Akurasi deteksi objek | Presisi dan recall dilaporkan per kelas pada video koridor dan jalan kampus beserta kasus gagal (gelap, silau, objek kecil atau jarang); ambang 50% dapat disetel ulang | Bandingkan dengan pelabelan manual |
| NF-07 | Aksesibilitas | Standar aksesibilitas web | Mengacu WCAG 2.2 level AA (usulan level) | axe, Lighthouse, tinjauan manual |
| NF-08 | Aksesibilitas | Kompatibilitas pembaca layar | Semua alur inti dapat diselesaikan dengan TalkBack dan VoiceOver | Uji manual NFR-01 |
| NF-09 | Aksesibilitas | Tombol dan kontras | Tombol minimal 48 px (usulan), rasio kontras teks minimal 4,5:1, urutan fokus logis, satu heading utama per halaman | axe, Lighthouse, tinjauan PR |
| NF-10 | Aksesibilitas (usulan) | Kejelasan suara di tempat bising | Kecepatan dan volume suara dapat diatur; kalimat deteksi diuji dapat dipahami pada lingkungan kampus yang ramai | UAT |
| NF-11 | Privasi | Penyimpanan data suara | Audio mentah tidak disimpan; yang disimpan hanya teks transkrip dan voiceprint; tidak ada kolom atau tabel untuk rekaman audio | Pemeriksaan skema; uji data nyata |
| NF-12 | Privasi | Persetujuan, transparansi, dan penghapusan | Pernyataan privasi dibacakan dan disetujui saat daftar; persetujuan pembicara dicatat (`consent_at`) sebelum sampel diambil; hapus pembicara atau seluruh data menghilangkan baris terkait di Supabase | Integration Test; cek tabel |
| NF-13 | Keamanan | Hak akses data | Row Level Security aktif pada semua tabel milik pengguna; pengguna hanya dapat membaca dan mengubah datanya sendiri | Uji RLS dengan dua akun |
| NF-14 | Keamanan | Kunci rahasia | Service role key hanya ada di environment backend, tidak pernah di frontend atau repositori | Pemeriksaan repositori dan bundel web |
| NF-15 | Keamanan | Koneksi | HTTPS dan wss; token Supabase diverifikasi sebelum sesi; CORS dibatasi ke domain produksi; Origin WebSocket diperiksa backend | Uji autentikasi WebSocket, uji origin lain |
| NF-16 | Keandalan | Server tidak tersedia | Pesan jelas dibacakan dan sambung ulang otomatis dengan jeda bertahap; tidak ada layar kosong | Uji manual: matikan tunnel saat sesi |
| NF-17 | Kompatibilitas | Perangkat dan peramban | Peramban modern di Android dan iOS dengan kamera dan mikrofon, wajib HTTPS; dukungan Vibration API di iOS diverifikasi lewat spike (SP-02) | Uji lintas perangkat |
| NF-18 | Kapasitas | Pengguna dan sesi aktif | 10 sampai 30 pengguna terdaftar; batas sesi aktif diatur di server (usulan awal 3); sesi di atas batas menerima pesan busy | Uji kapasitas 3, 5, dan 10 sesi |
| NF-19 | Biaya | Biaya operasional | Gratis atau minimum; tanpa API berbayar pihak ketiga; model AI dijalankan sendiri | Tinjauan arsitektur |

---

## 8. Arsitektur sistem

### 8.1 Komponen

| Komponen | Peran | Tempat berjalan | Penanggung jawab |
|---|---|---|---|
| Web (Next.js, App Router, TypeScript) | Antarmuka, akses kamera dan mikrofon, text-to-speech, getaran, klien WebSocket | Vercel (disajikan ke peramban ponsel) | Siti (Frontend) |
| Supabase | Akun anonim, basis data Postgres, Row Level Security | Supabase (layanan terkelola) | Maulana (skema dan RLS) |
| Backend (Python, FastAPI) | WebSocket, YOLO, Whisper, pyannote, logika posisi dan kalimat, penyimpanan hasil sesi | Laptop tim | Maulana (Backend dan AI) |
| Cloudflare Tunnel | Alamat publik HTTPS dan wss untuk laptop | Laptop tim ke jaringan Cloudflare | Maulana |

### 8.2 Alur data

```mermaid
flowchart TB
  subgraph HP["Ponsel pengguna (peramban)"]
    UI["Antarmuka Next.js"]
    MEDIA["getUserMedia: kamera dan mikrofon"]
    OUT["Web Speech Synthesis dan Vibration API"]
    WSC["Klien WebSocket useAiSocket"]
    UI --> MEDIA
    UI --> OUT
    MEDIA --> WSC
  end
  VERCEL["Vercel: hosting web"]
  SUPA[("Supabase: Auth anonim, Postgres, RLS")]
  CF["Cloudflare Tunnel"]
  subgraph LAPTOP["Laptop tim: backend FastAPI"]
    GW["Gerbang WebSocket, auth, session limit"]
    YOLO["YOLOv8 ringan: deteksi objek"]
    ASR["Whisper: ucapan ke teks"]
    DIA["pyannote: pemisahan pembicara dan voiceprint"]
    GW --> YOLO
    GW --> ASR
    ASR --> DIA
  end
  VERCEL -- "HTTPS: halaman web" --> UI
  UI -- "Supabase JS: akun, profil, pengaturan, riwayat, app_config (RLS)" --> SUPA
  WSC -- "wss + token" --> CF
  UI -- "HTTPS GET /health dan POST enroll" --> CF
  CF --> GW
  GW -- "service role key: simpan hasil sesi" --> SUPA
```

**Pembagian tugas.** Web membaca dan menulis profil, pengaturan, dan riwayat langsung ke Supabase (dilindungi RLS). Backend hanya menangani WebSocket AI dan menyimpan hasil sesi.

```mermaid
sequenceDiagram
  autonumber
  actor P as Pengguna
  participant W as Peramban (Next.js)
  participant S as Backend FastAPI
  participant Y as Modul YOLOv8
  participant D as Supabase
  P->>W: Tekan Mulai (Mode Tunanetra), izin kamera
  W->>S: auth (token Supabase)
  S->>D: Verifikasi token
  D-->>S: Token valid
  alt Batas sesi aktif tercapai
    S-->>W: busy
  else Sesi diterima
    S-->>W: ready (session_id)
    W->>S: start (mode dan pengaturan)
    loop 2 sampai 5 frame per detik
      W->>S: frame (JPEG diperkecil)
      S->>Y: Deteksi objek
      Y-->>S: Objek, keyakinan, kotak
      S-->>W: detections (kalimat)
      W-->>P: Suara dan getar
    end
    P->>W: Berhenti
    W->>S: stop
    S->>D: Simpan detection_logs, isi ended_at
  end
```

```mermaid
sequenceDiagram
  autonumber
  actor P as Pengguna
  participant W as Peramban (Next.js)
  participant S as Backend FastAPI
  participant A as Whisper
  participant R as pyannote
  participant D as Supabase
  P->>W: Tekan Mulai (Mode Tunarungu), izin mikrofon
  W->>S: auth (token Supabase) lalu start
  S->>D: Verifikasi token, muat voiceprint terdaftar
  S-->>W: ready (session_id)
  loop Selama sesi berjalan, potongan 2 sampai 5 detik
    W->>S: audio (PCM 16 kHz)
    S->>A: Transkripsi bahasa Indonesia
    A-->>S: Teks dan waktu
    S->>R: Pisahkan dan cocokkan pembicara
    R-->>S: Label atau nama pembicara
    S-->>W: transcript (teks, label, user_called)
    W-->>P: Teks tampil, getar bila nama disebut
  end
  W->>S: stop
  S->>D: Simpan transcript_lines, isi ended_at (audio dibuang)
```

### 8.3 Teknologi

| Lapisan | Pilihan | Catatan |
|---|---|---|
| Frontend | Next.js versi terbaru (App Router), TypeScript, Web Speech Synthesis (suara), Vibration API (getar) | Node.js 20 atau lebih baru; gaya dengan CSS Modules atau Tailwind (Siti memilih satu, bagian 19) |
| Auth dan basis data | Supabase: `signInAnonymously`, Postgres, RLS | `@supabase/supabase-js` |
| Backend | Python 3.11, FastAPI, WebSocket (uvicorn) | Pydantic v2 untuk validasi pesan |
| Deteksi objek | YOLOv8 varian ringan (`yolov8n`), DETR sebagai alternatif yang dipertimbangkan | Paket `ultralytics`; varian akhir ditetapkan setelah SP-01 |
| Suara ke teks | Whisper dijalankan lokal (open-source), tanpa API key | **[Keputusan implementasi]** pustaka `faster-whisper` (implementasi Whisper yang lebih cepat di CPU); ukuran model (`base` atau `small`) ditetapkan lewat SP-01 |
| Pemisahan pembicara | pyannote.audio dijalankan lokal; butuh token Hugging Face gratis sekali untuk mengunduh model | Model diarisasi dan model embedding pembicara; voiceprint = vektor embedding |
| Publikasi laptop | Cloudflare Tunnel (`cloudflared`) | Quick tunnel untuk uji; tunnel bernama untuk alamat tetap |
| OCR (TN-10, Rilis 2) | OCR lokal tanpa API berbayar | **[Keputusan implementasi]** Tesseract atau EasyOCR; diputuskan di Sprint 3 berdasarkan kecepatan |
| Model peramban (TN-17, Rilis 3) | ONNX Runtime Web (WebAssembly) | YOLOv8n diekspor ke ONNX |

**Penguncian versi** **[Keputusan implementasi]**. Daftar di atas sengaja tidak menyebut nomor versi karena belum ada instalasi pertama. Agent atau pengembang yang membuat kerangka (EN-01) wajib mencatat versi sebenarnya ke `docs/VERSIONS.md` (keluaran `npm ls --depth=0`, `pip freeze`, dan versi `cloudflared`) lalu mengunci lewat `package-lock.json` dan `requirements.txt` berversi tepat. Upgrade versi besar (Next.js, FastAPI, Pydantic, `ultralytics`, `pyannote.audio`) tidak dilakukan di tengah Sprint tanpa persetujuan Product Owner.


### 8.4 Strategi server AI

Utama: **laptop tim + Cloudflare Tunnel.**

- Laptop harus menyala, tersambung listrik, internet stabil, dan mode tidur dimatikan selama aplikasi dipakai.
- Quick tunnel memberi alamat acak yang berubah tiap dijalankan. Untuk alamat tetap perlu tunnel bernama dengan domain di Cloudflare.
- Agar alamat baru tidak perlu deploy ulang, web membaca alamat server dari tabel `app_config` di Supabase. Tim cukup memperbarui satu baris saat alamat berubah.
- Model dimuat **sekali saat server start**, bukan per permintaan; `/health` menjawab `loading` sampai semua model siap.

Cadangan (perlu diverifikasi sebelum dipakai):

- Hugging Face Spaces (Docker). Dokumentasi menyebut CPU Basic gratis, tetapi ada laporan komunitas bahwa Space Docker dengan hardware gratis kini butuh paket berbayar. Uji dengan Space kosong lebih dulu.
- Modal (serverless). Plan Starter menyertakan kredit komputasi bulanan dan ditagih per detik; cek syarat kredit dan pasang batas pengeluaran.
- Harga dan batas tier gratis sering berubah; cek halaman resmi masing-masing sebelum memutuskan. Bagian web dan Supabase tidak berubah, hanya alamat di `app_config`.

### 8.5 Anggaran tunda untuk NF-01 [Usulan]

Pembagian waktu ini adalah alat perencanaan, bukan hasil ukur. Angka sebenarnya diukur pada SP-01 dan System Test.

| Tahap (Mode Tunanetra) | Anggaran awal |
|---|---|
| Ambil frame, perkecil, kodekan JPEG di peramban | 30 sampai 60 ms |
| Unggah lewat Cloudflare Tunnel (sekali jalan) | 50 sampai 150 ms |
| Antre di server (frame lama dibuang) | 0 sampai 50 ms |
| Inferensi YOLO (CPU, `yolov8n`, gambar 320 sampai 480 px) | 80 sampai 250 ms |
| Logika posisi, jarak, bahaya, filter, kalimat | kurang dari 10 ms |
| Kirim balik `detections` | 50 sampai 150 ms |
| Mulai membacakan (Web Speech Synthesis) | 50 sampai 200 ms |
| **Total** | **sekitar 300 sampai 850 ms, target rata-rata di bawah 1000 ms** |

Bila total melebihi target: turunkan resolusi dan fps (NF-03), pakai varian model lebih ringan, atau gunakan GPU bila tersedia (bagian 15).


### 8.6 Anggaran tunda untuk NF-02 [Usulan]

Pembagian ini melengkapi 8.5 untuk Mode Tunarungu. Ini alat perencanaan, bukan hasil ukur; angka sebenarnya diukur pada SP-01 dan System Test. Berbeda dari Mode Tunanetra, tunda terbesar di sini adalah **menunggu potongan audio penuh**, sehingga `CHUNK_SECONDS` adalah tuas utama.

| Tahap (Mode Tunarungu) | Anggaran awal (potongan 3 detik) |
|---|---|
| Menunggu potongan audio penuh (ucapan rata-rata di tengah potongan; terburuk di awal potongan) | rata-rata 1,5 detik; terburuk 3 detik |
| Pengambilan PCM, base64, unggah lewat Cloudflare Tunnel | 50 sampai 200 ms |
| Whisper (`base`, CPU, 3 detik audio, `beam_size=1`, VAD) | 500 sampai 1500 ms |
| pyannote dan pencocokan voiceprint (jalan bersamaan dengan Whisper, tidak menambah bila lebih cepat) | 0 sampai 500 ms tambahan |
| Gabung teks dan label, deteksi nama, kirim `transcript` | 50 sampai 150 ms |
| Render di peramban | kurang dari 50 ms |
| **Total rata-rata** | **sekitar 2,2 sampai 3,9 detik; terburuk sekitar 3,8 sampai 5,4 detik** |

Bila rata-rata melebihi 5 detik: turunkan `CHUNK_SECONDS` ke 2, pakai `WHISPER_MODEL=tiny`, matikan pencocokan voiceprint pada Rilis 1, atau jalankan pyannote hanya tiap potongan kedua dan warisi label (bagian 18.6). Keputusan akhir mengikuti hasil SP-01 dan keputusan 5 (bagian 17).

---

## 9. Struktur folder

Struktur mengikuti PRD v1.0 bab 9 dan Bagian 3 subbab 2.3 (monorepo). Berkas bertanda **(+)** adalah tambahan di dalam folder yang sudah ada dan tidak mengubah struktur utama.

```text
aksesku/
├── .github/                                   (+) pendukung tingkat akar (Bagian 3)
│   ├── workflows/ci.yml                       pipeline CI (EN-04)
│   ├── pull_request_template.md               daftar periksa DoD
│   └── CODEOWNERS                             pemetaan pemilik kode
├── web/                                       Next.js, deploy ke Vercel
│   ├── app/
│   │   ├── layout.tsx
│   │   ├── page.tsx                           cek sesi, arahkan ke Daftar atau Beranda
│   │   ├── globals.css                        (+) token desain dan gaya dasar
│   │   ├── daftar/page.tsx
│   │   ├── beranda/page.tsx
│   │   ├── tunanetra/
│   │   │   ├── page.tsx                       kamera deteksi
│   │   │   └── transkrip/page.tsx
│   │   ├── tunarungu/
│   │   │   ├── page.tsx                       transkrip langsung
│   │   │   └── pembicara/page.tsx
│   │   ├── riwayat/
│   │   │   ├── suara/page.tsx
│   │   │   └── transkrip/page.tsx
│   │   ├── profil/page.tsx
│   │   └── pengaturan/page.tsx
│   ├── components/
│   │   ├── BigButton.tsx
│   │   ├── CameraView.tsx
│   │   ├── TranscriptLine.tsx
│   │   ├── SpeakerLabel.tsx
│   │   ├── ServerStatus.tsx
│   │   ├── PageShell.tsx                      (+) h1, tombol kembali ke Beranda, region aria-live
│   │   └── ConfirmDialog.tsx                  (+) dialog konfirmasi aksesibel
│   ├── hooks/
│   │   ├── useCamera.ts
│   │   ├── useMicrophone.ts
│   │   ├── useAiSocket.ts
│   │   ├── useWarmup.ts
│   │   ├── useSpeech.ts
│   │   ├── useVibrate.ts
│   │   ├── useRequireSession.ts               (+) penjaga sesi
│   │   └── useVoiceCommand.ts                 (+) perintah suara "mulai" dan "berhenti"
│   ├── lib/
│   │   ├── supabase.ts
│   │   ├── config.ts                          baca alamat server dari app_config
│   │   ├── tts.ts
│   │   ├── protocol.ts                        (+) tipe pesan WebSocket (sama dengan bagian 11)
│   │   └── palette.ts                         (+) warna pembicara
│   ├── public/
│   │   └── worklets/pcm-processor.js          (+) AudioWorklet pengambil audio PCM 16 kHz
│   ├── tests/                                 (+) Vitest
│   ├── .env.example                           (+) nama variabel tanpa nilai
│   └── package.json
│
├── backend/                                   Python FastAPI, berjalan di laptop
│   ├── app/
│   │   ├── main.py                            start server, muat model sekali
│   │   ├── api/
│   │   │   ├── health.py                      endpoint ringan untuk warm-up
│   │   │   └── speakers.py                    (+) POST enroll voiceprint (Rilis 2, TR-04)
│   │   ├── ws/
│   │   │   ├── tunanetra.py
│   │   │   └── tunarungu.py
│   │   ├── services/
│   │   │   ├── yolo_detector.py
│   │   │   ├── whisper_stt.py
│   │   │   ├── diarization.py
│   │   │   ├── voiceprint.py
│   │   │   ├── camera_quality.py              (+) TN-13 (Rilis 2)
│   │   │   └── ocr.py                         (+) TN-10 (Rilis 2)
│   │   ├── logic/
│   │   │   ├── posisi_jarak.py
│   │   │   ├── prioritas_bahaya.py
│   │   │   ├── filter_ulang.py
│   │   │   ├── kalimat_id.py
│   │   │   └── label_id.py                    (+) peta label COCO ke bahasa Indonesia
│   │   └── core/
│   │       ├── config.py
│   │       ├── auth.py                        verifikasi token Supabase
│   │       ├── session_limit.py               batasi sesi aktif
│   │       ├── supabase_client.py
│   │       └── schemas.py                     (+) model Pydantic untuk pesan WebSocket
│   ├── tests/                                 pytest (logic/, health, auth, session_limit)
│   ├── requirements.txt
│   ├── Dockerfile                             opsional, untuk hosting cadangan
│   └── .env.example
│
├── supabase/
│   ├── migrations/
│   │   ├── 001_init.sql                       skema, RLS, trigger (bagian 10), Rilis 1
│   │   ├── 002_emergency_contact.sql          (+) TN-16, dibuat saat item dikerjakan (Rilis 3)
│   │   └── 003_recovery_codes.sql             (+) PL-07, dibuat saat item dikerjakan (Rilis 3)
│   ├── seed.sql                               isi awal app_config
│   └── config.toml                            anonymous sign-ins aktif
│
├── .gitignore                                 (+)
└── README.md                                  (+)
```

Aturan berkas:

- **Satu berkas satu tanggung jawab.** Logika (`logic/`) tidak boleh mengimpor model AI maupun Supabase, agar dapat diuji tanpa bobot model (syarat CI, bagian 21).
- Berkas bobot model **tidak** masuk repositori; diunduh saat server dijalankan. Rekaman suara uji tidak diunggah ke repositori.
- Folder `backend/app/services/` hanya memanggil model; `backend/app/logic/` hanya berisi fungsi murni.

---

## 10. Model data dan basis data

Basis data memakai **tujuh tabel** yang sama dengan ERD dan kamus data Bagian 2 (Tabel 4.9 sampai 4.15) dan data store D1 sampai D7 pada DFD Level 0. Nama kolom dan relasi tidak diubah. Tipe data, batasan (`check`), indeks, dan trigger adalah **[Keputusan implementasi]** karena Bagian 2 menyebut tipe data sebagai usulan yang ditetapkan saat migrasi dibuat.

### 10.1 Entity Relationship Diagram

```mermaid
erDiagram
  PROFILES ||--|| SETTINGS : "memiliki"
  PROFILES ||--o{ SPEAKERS : "mendaftarkan"
  PROFILES ||--o{ TRANSCRIPTS : "memiliki"
  TRANSCRIPTS ||--o{ TRANSCRIPT_LINES : "berisi"
  TRANSCRIPTS ||--o{ DETECTION_LOGS : "berisi"
  SPEAKERS |o--o{ TRANSCRIPT_LINES : "dirujuk"
  PROFILES {
    uuid id PK
    text display_name
    text default_mode
    text last_mode
    timestamptz consent_at
    timestamptz created_at
  }
  SETTINGS {
    uuid user_id PK
    numeric tts_rate
    numeric tts_volume
    boolean vibration_enabled
    numeric font_scale
    timestamptz updated_at
  }
  SPEAKERS {
    uuid id PK
    uuid owner_id FK
    text name
    timestamptz consent_at
    bytea voiceprint
    timestamptz created_at
  }
  TRANSCRIPTS {
    uuid id PK
    uuid user_id FK
    text mode
    timestamptz started_at
    timestamptz ended_at
  }
  TRANSCRIPT_LINES {
    uuid id PK
    uuid transcript_id FK
    uuid speaker_id FK
    text speaker_label
    text text
    integer offset_ms
    boolean is_user_called
    timestamptz created_at
  }
  DETECTION_LOGS {
    uuid id PK
    uuid transcript_id FK
    text sentence
    jsonb objects
    boolean is_danger
    boolean flagged_wrong
    timestamptz created_at
  }
  APP_CONFIG {
    text key PK
    text value
    timestamptz updated_at
  }
```

Kardinalitas (Tabel 4.7 Bagian 2): profiles-settings 1:1; profiles-speakers 1:N; profiles-transcripts 1:N; transcripts-transcript_lines 1:N; transcripts-detection_logs 1:N; speakers-transcript_lines 1:N (opsional, `speaker_id` boleh kosong untuk pembicara yang belum terdaftar); `app_config` berdiri sendiri. Tabel `transcripts` dipakai bersama kedua mode: sesi `tunarungu` berisi `transcript_lines`, sesi `tunanetra` berisi `detection_logs`.

### 10.2 Aturan penghapusan (Tabel 4.8 Bagian 2)

| Yang dihapus | Dampak |
|---|---|
| `transcripts` | Seluruh `transcript_lines` dan `detection_logs` turunannya ikut terhapus (cascade) |
| `speakers` | Baris `speakers` beserta voiceprint dihapus |
| Baris `speakers` yang dirujuk `transcript_lines` | `speaker_id` dikosongkan; `text` dan `speaker_label` tetap ada (`ON DELETE SET NULL`) |
| Seluruh data pengguna | `profiles`, `settings`, `speakers`, `transcripts`, dan turunannya dihapus (`ON DELETE CASCADE` dari `profiles`) |

### 10.3 Migrasi `supabase/migrations/001_init.sql`

> **Status pemeriksaan.** Skrip di bawah (001, seed, 002, 003) sudah dijalankan pada PostgreSQL 16 dengan tiruan skema `auth` Supabase (`auth.users`, `auth.uid()`, peran `anon`, `authenticated`, `service_role`) dan lulus uji dua akun: akun lain tidak dapat membaca atau mengubah data; `flagged_wrong` satu-satunya kolom `detection_logs` yang dapat diubah klien; `anon` tidak punya akses; `app_config` hanya terbaca; penghapusan profil dan pembicara mengikuti aturan cascade. Pemeriksaan ini tidak menggantikan uji RLS pada project Supabase yang asli (EN-02, NF-13).

```sql
-- 001_init.sql
-- Skema AksesKu (Rilis 1 dan 2). Sama dengan kamus data Bagian 2 (Tabel 4.9 sampai 4.15).
-- Jalankan lewat `supabase db push` atau tempel di SQL Editor Supabase.
-- Tidak ada kolom atau tabel untuk rekaman audio (NF-11).

-- ============ TABEL ============

create table public.profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  display_name  text        not null check (char_length(display_name) between 1 and 50),
  default_mode  text        not null check (default_mode in ('tunanetra', 'tunarungu')),
  last_mode     text                 check (last_mode    in ('tunanetra', 'tunarungu')),
  consent_at    timestamptz not null,
  created_at    timestamptz not null default now()
);

create table public.settings (
  user_id            uuid primary key references public.profiles (id) on delete cascade,
  tts_rate           numeric     not null default 1.0  check (tts_rate    between 0.5 and 2.0),
  tts_volume         numeric     not null default 1.0  check (tts_volume  between 0.0 and 1.0),
  vibration_enabled  boolean     not null default true,
  font_scale         numeric     not null default 1.25 check (font_scale  between 1.0 and 2.0),
  updated_at         timestamptz not null default now()
);

create table public.speakers (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid        not null references public.profiles (id) on delete cascade,
  name        text        not null check (char_length(name) between 1 and 50),
  consent_at  timestamptz not null,
  voiceprint  bytea       not null,          -- ciri suara (vektor), BUKAN rekaman audio
  created_at  timestamptz not null default now()
);
create index speakers_owner_idx on public.speakers (owner_id);

create table public.transcripts (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid        not null references public.profiles (id) on delete cascade,
  mode        text        not null check (mode in ('tunanetra', 'tunarungu')),
  started_at  timestamptz not null default now(),
  ended_at    timestamptz
);
create index transcripts_user_started_idx on public.transcripts (user_id, started_at desc);

create table public.transcript_lines (
  id              uuid primary key default gen_random_uuid(),
  transcript_id   uuid        not null references public.transcripts (id) on delete cascade,
  speaker_id      uuid                 references public.speakers (id) on delete set null,
  speaker_label   text        not null,
  text            text        not null,
  offset_ms       integer     not null check (offset_ms >= 0),
  is_user_called  boolean     not null default false,
  created_at      timestamptz not null default now()
);
create index transcript_lines_tr_idx on public.transcript_lines (transcript_id, offset_ms);
create index transcript_lines_speaker_idx on public.transcript_lines (speaker_id);

create table public.detection_logs (
  id             uuid primary key default gen_random_uuid(),
  transcript_id  uuid        not null references public.transcripts (id) on delete cascade,
  sentence       text        not null,
  objects        jsonb       not null default '[]'::jsonb,
  is_danger      boolean     not null default false,
  flagged_wrong  boolean     not null default false,
  created_at     timestamptz not null default now()
);
create index detection_logs_tr_idx on public.detection_logs (transcript_id, created_at);

create table public.app_config (
  key         text primary key,
  value       text        not null,
  updated_at  timestamptz not null default now()
);

-- ============ TRIGGER ============

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger settings_set_updated_at   before update on public.settings
  for each row execute function public.set_updated_at();
create trigger app_config_set_updated_at before update on public.app_config
  for each row execute function public.set_updated_at();

-- Satu baris settings otomatis untuk setiap profil baru
create or replace function public.handle_new_profile()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.settings (user_id) values (new.id) on conflict do nothing;
  return new;
end;
$$;

create trigger on_profile_created after insert on public.profiles
  for each row execute function public.handle_new_profile();

-- ============ ROW LEVEL SECURITY (NF-13) ============
-- Akun anonim memakai peran `authenticated`, jadi kebijakan berdasarkan id pengguna, bukan peran.
-- Backend menulis hasil sesi memakai service role key (melewati RLS).

alter table public.profiles         enable row level security;
alter table public.settings         enable row level security;
alter table public.speakers         enable row level security;
alter table public.transcripts      enable row level security;
alter table public.transcript_lines enable row level security;
alter table public.detection_logs   enable row level security;
alter table public.app_config       enable row level security;

-- profiles: pemilik membaca, membuat, mengubah, menghapus barisnya sendiri
create policy profiles_own on public.profiles
  for all to authenticated
  using      (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- settings: pemilik penuh
create policy settings_own on public.settings
  for all to authenticated
  using      (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- speakers: pemilik membaca dan menghapus; penulisan (voiceprint) hanya lewat backend
create policy speakers_select_own on public.speakers
  for select to authenticated using (owner_id = (select auth.uid()));
create policy speakers_delete_own on public.speakers
  for delete to authenticated using (owner_id = (select auth.uid()));

-- transcripts: pemilik membaca dan menghapus; pembuatan sesi lewat backend
create policy transcripts_select_own on public.transcripts
  for select to authenticated using (user_id = (select auth.uid()));
create policy transcripts_delete_own on public.transcripts
  for delete to authenticated using (user_id = (select auth.uid()));

-- transcript_lines: lewat kepemilikan transcripts induknya
create policy lines_select_own on public.transcript_lines
  for select to authenticated using (
    exists (select 1 from public.transcripts t
            where t.id = transcript_id and t.user_id = (select auth.uid())));

-- detection_logs: pemilik membaca, menandai salah (hanya kolom flagged_wrong), menghapus
create policy logs_select_own on public.detection_logs
  for select to authenticated using (
    exists (select 1 from public.transcripts t
            where t.id = transcript_id and t.user_id = (select auth.uid())));
create policy logs_update_own on public.detection_logs
  for update to authenticated
  using (exists (select 1 from public.transcripts t
                 where t.id = transcript_id and t.user_id = (select auth.uid())))
  with check (exists (select 1 from public.transcripts t
                      where t.id = transcript_id and t.user_id = (select auth.uid())));
create policy logs_delete_own on public.detection_logs
  for delete to authenticated using (
    exists (select 1 from public.transcripts t
            where t.id = transcript_id and t.user_id = (select auth.uid())));

-- app_config: dibaca pengguna yang sudah masuk; TIDAK ada kebijakan tulis untuk pengguna
create policy app_config_read on public.app_config
  for select to authenticated using (true);

-- Pembatasan kolom: klien hanya boleh mengubah flagged_wrong pada detection_logs
revoke update on public.detection_logs from authenticated;
grant  update (flagged_wrong) on public.detection_logs to authenticated;

-- Pengguna tidak masuk (anon) tidak punya akses apa pun
revoke all on all tables in schema public from anon;
```

`supabase/seed.sql`:

```sql
insert into public.app_config (key, value) values
  ('ai_http_url', 'https://GANTI-DENGAN-ALAMAT-TUNNEL.trycloudflare.com'),
  ('ai_ws_url',   'wss://GANTI-DENGAN-ALAMAT-TUNNEL.trycloudflare.com')
on conflict (key) do nothing;
```

`supabase/config.toml` (bagian yang perlu diperhatikan; sisanya bawaan `supabase init`):

```toml
[auth]
enable_anonymous_sign_ins = true

[auth.rate_limit]
# Batas login anonim per alamat IP per jam (bawaan 30). Naikkan bila banyak pengguna mendaftar lewat WiFi yang sama (R-03).
anonymous_users = 30
```

Pada proyek Supabase yang dikelola lewat dashboard, aktifkan **Authentication, Sign In / Providers, Anonymous Sign-Ins** dan atur batas login anonim di pengaturan rate limit.

### 10.4 Migrasi lanjutan (hanya bila fiturnya dikerjakan)

Tabel dasar tetap tujuh. Dua fitur Rilis 3 membutuhkan tambahan kecil; keduanya dikerjakan sebagai berkas migrasi baru dan didokumentasikan sebagai perubahan skema pada PR (DoD, bagian 20).

```sql
-- 002_emergency_contact.sql (TN-16, Sprint 5)
alter table public.profiles add column emergency_contact text;  -- nomor ponsel kontak darurat

-- 003_recovery_codes.sql (PL-07, Sprint 5)
create table public.recovery_codes (
  user_id     uuid primary key references public.profiles (id) on delete cascade,
  code_hash   text        not null,        -- HMAC kode; kode asli hanya ditampilkan sekali
  created_at  timestamptz not null default now()
);
alter table public.recovery_codes enable row level security;
-- Tidak ada kebijakan untuk klien: pembuatan dan klaim kode hanya lewat backend (service role).
revoke all on public.recovery_codes from anon, authenticated;  -- lapis kedua selain RLS

-- Memindahkan seluruh data akun lama ke akun anonim baru dalam satu transaksi.
-- profiles.id adalah FK ke auth.users sehingga id tidak diubah: profil baru dibuat atau diisi,
-- data turunan dialihkan, lalu profil lama dihapus. Akun auth lama dihapus backend lewat Admin API.
create or replace function public.claim_recovery(p_old uuid, p_new uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_old = p_new then raise exception 'akun sama'; end if;
  if not exists (select 1 from profiles where id = p_old) then raise exception 'profil lama tidak ada'; end if;

  insert into profiles (id, display_name, default_mode, last_mode, consent_at, created_at, emergency_contact)
    select p_new, display_name, default_mode, last_mode, consent_at, created_at, emergency_contact
    from profiles where id = p_old
  on conflict (id) do update set
    display_name = excluded.display_name, default_mode = excluded.default_mode,
    last_mode = excluded.last_mode, consent_at = excluded.consent_at,
    emergency_contact = excluded.emergency_contact;

  delete from settings where user_id = p_new;                 -- settings bawaan akun baru
  update settings    set user_id  = p_new where user_id  = p_old;
  update speakers    set owner_id = p_new where owner_id = p_old;
  update transcripts set user_id  = p_new where user_id  = p_old;
  delete from recovery_codes where user_id = p_old;           -- kode sekali pakai
  delete from profiles where id = p_old;                      -- tidak ada turunan yang ikut terhapus
end;
$$;
revoke all on function public.claim_recovery(uuid, uuid) from public, anon, authenticated;
grant execute on function public.claim_recovery(uuid, uuid) to service_role;
```

Cara kerja PL-07 ada di bagian 6.5 (endpoint `POST /api/recovery/create` dan `POST /api/recovery/claim`). Skrip 003 di atas sudah dijalankan pada PostgreSQL 16 dengan tiruan skema `auth` Supabase: data profil, pengaturan, pembicara, sesi, dan baris transkrip berpindah ke akun baru, profil lama hilang, dan peran `authenticated` ditolak memanggil fungsinya. Uji ulang pada project Supabase asli saat item dikerjakan.

---

## 11. Kontrak API dan WebSocket

### 11.1 Endpoint

| Endpoint | Fungsi | Autentikasi |
|---|---|---|
| `GET /health` | Cek kesiapan server untuk warm-up. Jawaban: `status` (`loading` atau `ready`), `active_sessions`, `max_sessions` | Tidak ada (ringan, tanpa data pengguna) |
| `WS /ws/tunanetra` | Aliran frame kamera dan hasil deteksi | Pesan `auth` pertama |
| `WS /ws/tunarungu` | Aliran potongan audio dan hasil transkrip | Pesan `auth` pertama |
| `POST /api/speakers/enroll` (Rilis 2, TR-04) | Mengubah sampel suara 10 sampai 30 detik menjadi voiceprint dan menyimpannya | Header `Authorization: Bearer <token Supabase>` |
| `POST /api/recovery/create` (Rilis 3, PL-07) | Membuat kode pemulihan, ditampilkan sekali | Header `Authorization: Bearer <token Supabase>` |
| `POST /api/recovery/claim` (Rilis 3, PL-07) | Memindahkan data akun lama ke akun baru memakai kode | Header `Authorization: Bearer <token akun baru>` |

Contoh jawaban `/health`:

```json
{ "status": "ready", "active_sessions": 1, "max_sessions": 3 }
```

Status yang ditampilkan di web (PL-06): `status = "loading"` menjadi **menyiapkan**; `status = "ready"` dan `active_sessions < max_sessions` menjadi **siap**; `status = "ready"` dan `active_sessions >= max_sessions` menjadi **penuh**; permintaan gagal atau kedaluwarsa menjadi **tidak tersedia**.

```mermaid
stateDiagram-v2
  [*] --> Memeriksa
  Memeriksa --> Menyiapkan: health loading
  Memeriksa --> Siap: health ready dan sesi di bawah batas
  Memeriksa --> Penuh: health ready dan sesi sama dengan batas
  Memeriksa --> TidakTersedia: gagal atau kedaluwarsa
  Menyiapkan --> Siap: health ready
  Menyiapkan --> TidakTersedia: lebih dari 90 detik
  Siap --> Penuh: sesi mencapai batas
  Penuh --> Siap: sesi berkurang
  TidakTersedia --> Memeriksa: tombol Coba lagi
```

### 11.2 Pesan WebSocket

Semua pesan berupa **JSON teks** dengan bidang `type` **[Keputusan implementasi]**. Gambar dan audio dikirim sebagai string **base64** di bidang `data` agar mudah diperiksa dan dites; optimasi ke bingkai biner dapat dilakukan bila hasil SP-01 menunjukkan perlunya. Token **tidak** dikirim lewat query string karena bisa tercatat di log; pesan pertama dari klien selalu `auth`.

**Klien ke server**

| Pesan | Isi | Rilis |
|---|---|---|
| `auth` | `token` (token akun Supabase) | 1 |
| `start` | `mode`, `settings` (misalnya `confidence_threshold` 0,5; `fps`; `chunk_seconds`; `target_label` untuk TN-09) | 1 |
| `frame` (tunanetra) | `seq`, `w`, `h`, `data` (JPEG diperkecil, base64) | 1 |
| `audio` (tunarungu) | `seq`, `sample_rate` (16000), `data` (PCM 16-bit little-endian mono, 2 sampai 5 detik, base64) | 1 |
| `stop` | mengakhiri sesi | 1 |
| `ping` | tanda hidup berkala tiap 15 detik **[Keputusan implementasi, mewujudkan "ping berkala" PRD]** | 1 |
| `command` | `name`: `ocr` atau `summary` (TN-10, TN-11) | 2 |

**Server ke klien**

| Pesan | Isi | Rilis |
|---|---|---|
| `ready` | server siap menerima data; `session_id` (id baris `transcripts`) | 1 |
| `busy` | batas sesi aktif tercapai, beserta `message` yang dibacakan | 1 |
| `detections` | `seq`, `items` (`label`, `confidence`, `position`, `distance`, `danger`), `sentence`, `speak`; Rilis 2: `log_id` (id `detection_logs`, untuk TN-15) | 1 |
| `transcript` | `seq`, `speaker_label`, `speaker_id`, `text`, `start_ms`, `end_ms`, `user_called` | 1 |
| `notice` | `code` dan `message`, misalnya "Gambar kurang jelas" | 1 |
| `error` | `code` dan `message` yang dapat dibacakan | 1 |
| `pong` | jawaban `ping` | 1 |
| `info` | `kind` (`ocr` atau `summary`), `text`, `speak` | 2 |

Bidang tambahan (`session_id`, `log_id`, `pong`, `info`, `ping`, `command`) bersifat aditif: klien Rilis 1 yang tidak mengenalnya tetap berfungsi. Kontrak tiga pesan awal (`auth`, `start`, `ready`) tidak berubah.

**Contoh pesan:**

```json
{ "type": "auth", "token": "<access token Supabase>" }

{ "type": "start", "mode": "tunanetra",
  "settings": { "confidence_threshold": 0.5, "fps": 3 } }

{ "type": "ready", "session_id": "5b1f0c9e-6f3a-4c2d-9a55-0d3e2c7f1a10" }

{ "type": "frame", "seq": 42, "w": 480, "h": 360, "data": "<base64 JPEG>" }

{ "type": "detections", "seq": 42,
  "items": [ { "label": "motor", "confidence": 0.87, "position": "kiri",
               "distance": "dekat", "danger": true } ],
  "sentence": "Awas, ada motor di kiri, dekat.", "speak": true }

{ "type": "start", "mode": "tunarungu",
  "settings": { "chunk_seconds": 3, "sample_rate": 16000 } }

{ "type": "audio", "seq": 7, "sample_rate": 16000, "data": "<base64 PCM16>" }

{ "type": "transcript", "seq": 7, "speaker_label": "Pembicara 2", "speaker_id": null,
  "text": "Baik, kita mulai dari bab pertama.", "start_ms": 21000, "end_ms": 24000,
  "user_called": false }

{ "type": "notice", "code": "image_unclear", "message": "Gambar kurang jelas." }

{ "type": "busy", "message": "Server sedang penuh, coba lagi sebentar." }

{ "type": "error", "code": "auth_failed", "message": "Sesi tidak valid, silakan daftar ulang." }
```

**Definisi tipe (TypeScript, `web/lib/protocol.ts`):**

```ts
export type Mode = "tunanetra" | "tunarungu";
export type Position = "kiri" | "tengah" | "kanan";
export type Distance = "dekat" | "sedang" | "jauh";

export type ClientMessage =
  | { type: "auth"; token: string }
  | { type: "start"; mode: Mode; settings: StartSettings }
  | { type: "frame"; seq: number; w: number; h: number; data: string }
  | { type: "audio"; seq: number; sample_rate: 16000; data: string }
  | { type: "command"; name: "ocr" | "summary" }
  | { type: "ping" }
  | { type: "stop" };

export interface StartSettings {
  confidence_threshold?: number; // baku 0.5
  fps?: number;                  // 2 sampai 5, baku 3
  chunk_seconds?: number;        // 2 sampai 5, baku 3
  sample_rate?: 16000;
  target_label?: string | null;  // TN-09
}

export interface DetectedItem {
  label: string; confidence: number; position: Position; distance: Distance; danger: boolean;
}

export type ServerMessage =
  | { type: "ready"; session_id?: string }
  | { type: "busy"; message: string }
  | { type: "detections"; seq: number; items: DetectedItem[]; sentence: string; speak: boolean; log_id?: string }
  | { type: "transcript"; seq: number; speaker_label: string; speaker_id: string | null;
      text: string; start_ms: number; end_ms: number; user_called: boolean }
  | { type: "notice"; code: NoticeCode; message: string }
  | { type: "error"; code: ErrorCode; message: string }
  | { type: "info"; kind: "ocr" | "summary"; text: string; speak: boolean }
  | { type: "pong" };

export type NoticeCode = "image_unclear" | "low_light" | "blurry" | "covered" | "no_text";
export type ErrorCode  = "auth_failed" | "bad_message" | "bad_state" | "payload_too_large"
                       | "model_loading" | "rate_limited" | "internal";
```

### 11.3 Siklus sesi dan aturan server

```mermaid
stateDiagram-v2
  [*] --> Terhubung: WebSocket terbuka dan Origin diizinkan
  Terhubung --> Terautentikasi: auth valid
  Terhubung --> [*]: tidak ada auth dalam 10 detik atau token tidak valid
  Terautentikasi --> Siap: start diterima dan slot sesi tersedia
  Terautentikasi --> Ditolak: batas sesi aktif tercapai, kirim busy
  Siap --> Berjalan: ready dikirim, frame atau audio diterima
  Berjalan --> Berjalan: frame atau audio, detections atau transcript
  Berjalan --> Selesai: stop atau koneksi putus
  Selesai --> [*]: isi ended_at, lepas slot sesi
  Ditolak --> [*]: tutup dengan kode 1013
```

Aturan server:

1. **Origin.** Browser tidak menerapkan CORS pada WebSocket, sehingga backend memeriksa header `Origin` terhadap `ALLOWED_ORIGINS` dan menolak asal lain (tutup kode 4403).
2. **Autentikasi.** Token Supabase diverifikasi sebelum sesi dimulai; token tidak valid ditolak dengan `error` (`auth_failed`) lalu ditutup kode 4401. Bila pesan `auth` tidak datang dalam 10 detik, koneksi ditutup (kode 4408).
3. **Batas sesi.** Jumlah sesi aktif dibatasi (`session_limit.py`, nilai dari `MAX_SESSIONS`, usulan awal 3). Sesi di atas batas menerima `busy` lalu koneksi ditutup (kode 1013). Slot dilepas pada `stop`, putus koneksi, atau galat.
4. **Frame menumpuk dibuang.** Server hanya menyimpan frame terbaru; frame lama yang belum sempat diproses dibuang agar tunda tidak menumpuk (NF-03).
5. **Ping dan sambung ulang.** Klien mengirim `ping` tiap 15 detik dan menyambung ulang otomatis dengan jeda bertahap (1, 2, 4, 8, lalu 15 detik, ditambah acak kecil). Setelah 5 kali gagal berturut-turut, status menjadi tidak tersedia dengan tombol Coba lagi. Setiap sambungan ulang memulai sesi baru.
6. **Model dimuat sekali** saat server start; `/health` menjawab `loading` sampai model siap. WebSocket yang masuk saat `loading` menerima `error` (`model_loading`).
7. **Batas ukuran.** `frame` maksimal 512 KB, `audio` maksimal 1 MB; melebihi batas dijawab `error` (`payload_too_large`) tanpa menutup koneksi.
8. **Urutan pesan.** Pesan di luar urutan (misalnya `frame` sebelum `start`) dijawab `error` (`bad_state`).
9. **Privasi.** Frame JPEG dan potongan audio hanya diproses di memori dan dibuang setelah selesai. Yang disimpan hanya kalimat deteksi (beserta daftar objek) dan teks transkrip (beserta label pembicara).
10. **Penyimpanan.** Baris `transcripts` dibuat saat `ready` (id dikirim sebagai `session_id`); `detection_logs` atau `transcript_lines` ditulis saat kalimat atau ucapan jadi; `ended_at` diisi saat sesi selesai atau terputus.

### 11.4 Pendaftaran voiceprint (Rilis 2, TR-04)

`POST /api/speakers/enroll`, header `Authorization: Bearer <token>`, isi JSON:

```json
{ "name": "Pak Bambang",
  "consent_at": "2026-12-12T08:30:00Z",
  "sample_rate": 16000,
  "audio": "<base64 PCM16 mono, 10 sampai 30 detik>" }
```

Jawaban sukses `201`: `{ "id": "<uuid speaker>", "name": "Pak Bambang" }`. Galat: `400` (durasi di luar 10 sampai 30 detik, nama kosong, persetujuan kosong), `401` (token tidak valid), `503` (model belum siap atau server penuh). Backend menghitung embedding pembicara, menyimpan `speakers` (`name`, `consent_at`, `voiceprint`) memakai service role, lalu **membuang sampel audio**. CORS endpoint ini memakai `ALLOWED_ORIGINS` yang sama dengan `/health`.

---

## 12. Autentikasi dan privasi

### 12.1 Autentikasi

- **Daftar sekali.** Web memanggil `signInAnonymously()`; sesi tersimpan di peramban sehingga tidak ada login ulang.
- **Batas akun anonim.** Akun anonim hilang jika data peramban dihapus atau perangkat diganti. Kode pemulihan (PL-07) adalah opsi Rilis 3.
- **Batas pendaftaran.** Supabase membatasi login anonim per alamat IP per jam (bawaan 30, dapat diubah). Bila banyak pengguna mendaftar bersamaan lewat WiFi yang sama, naikkan batas atau jadwalkan pendaftaran bergantian (R-03).
- **CAPTCHA.** Disarankan Supabase untuk mencegah penyalahgunaan, tetapi menjadi hambatan bagi pengguna tunanetra. Bila dipakai, pilih yang tidak terlihat (invisible) dan uji dengan pembaca layar.
- **Verifikasi token di backend** **[Keputusan implementasi]**: `core/auth.py` memverifikasi token dengan memanggil Supabase Auth (`auth.get_user(token)`) memakai klien service, dan menyimpan hasilnya di memori selama 60 detik per token agar tidak menambah tunda. Token yang kedaluwarsa ditolak.

### 12.2 Data yang disimpan dan tidak disimpan

| Data | Disimpan? | Di mana | Catatan |
|---|---|---|---|
| Nama pengguna, mode utama, waktu persetujuan | Ya | `profiles` | Dapat diubah dan dihapus |
| Pengaturan suara, getaran, ukuran huruf | Ya | `settings` | |
| Kalimat deteksi dan daftar objek | Ya | `detection_logs` | Per sesi; dapat dihapus |
| Teks transkrip dan label pembicara | Ya | `transcript_lines` | Per sesi; dapat dihapus |
| Nama pembicara terdaftar dan voiceprint (ciri suara) | Ya, hanya setelah persetujuan | `speakers` | Dapat dihapus kapan saja; voiceprint bukan rekaman |
| Rekaman audio mentah (Mode Tunarungu dan sampel pendaftaran) | **Tidak** | Hanya di memori saat diproses | Dibuang segera setelah selesai |
| Gambar kamera | **Tidak** | Hanya di memori saat diproses | Tidak ada tabel atau kolom gambar |
| Wajah atau data biometrik wajah | **Tidak** | | Di luar lingkup (bagian 1.4) |

### 12.3 Rancangan pernyataan privasi (tampil di /daftar, dibacakan)

> **Pernyataan privasi AksesKu.** AksesKu adalah alat bantu, bukan pengganti tongkat atau pendamping. Rekaman suara Anda tidak disimpan. Yang disimpan hanya teks percakapan, kalimat hasil pengenalan objek, dan, bila Anda atau seorang pembicara menyetujui, ciri suara berupa angka (bukan rekaman) untuk mengenali nama. Gambar kamera tidak disimpan. Anda dapat menghapus satu pembicara, satu sesi, atau seluruh data kapan saja dari halaman Riwayat dan Pengaturan. Perintah suara "mulai" dan "berhenti" diproses oleh layanan pengenalan suara pada peramban Anda. Dengan mencentang kotak di bawah, Anda menyetujui pernyataan ini.

Untuk pendaftaran pembicara, teks persetujuan tersendiri tampil di /tunarungu/pembicara (bagian 5.4.7). Persetujuan dicatat di `consent_at`.

### 12.4 Kunci rahasia dan keamanan koneksi

- `SUPABASE_SERVICE_ROLE_KEY` hanya ada di environment backend (berkas `.env` laptop server), tidak pernah di frontend, repositori, atau bundel web (NF-14). Frontend hanya memakai kunci publik (`NEXT_PUBLIC_SUPABASE_ANON_KEY`).
- Semua lalu lintas memakai HTTPS dan wss (NF-15). Origin WebSocket dan CORS `/health` dibatasi ke domain produksi Vercel (alamat preview deploy tidak dimasukkan karena berubah tiap push).
- Persetujuan, RLS, opsi hapus, dan tidak menyimpan audio mentah adalah mitigasi utama risiko kebocoran data suara (R-08).
- Fitur hapus mencegah voiceprint dipakai lagi oleh AksesKu, tetapi tidak dapat menarik salinan yang sudah telanjur bocor; hal ini disampaikan dalam pernyataan privasi.
- Percakapan dapat memuat ucapan pihak yang belum menyetujui (misalnya dosen yang belum terdaftar). Transkrip hanya dapat diakses pemilik sesi, dan hal ini diuji bersama pengguna (R-08).

---

## 13. Deploy dan operasional

### 13.1 Urutan deploy

| Langkah | Tindakan | Hasil yang diperiksa |
|---|---|---|
| 1. Supabase | Buat project; jalankan `supabase/migrations/001_init.sql` (lewat `supabase db push` atau SQL Editor) lalu `seed.sql`; aktifkan **Anonymous Sign-Ins** di Authentication > Providers; atur batas login anonim (Authentication > Rate Limits) | Tujuh tabel ada; RLS aktif; `signInAnonymously()` berhasil dari konsol |
| 2. Backend di laptop | Buat lingkungan virtual, `pip install -r requirements.txt`, isi `backend/.env`, jalankan `uvicorn app.main:app --host 127.0.0.1 --port 8000`; pertama kali berjalan, model diunduh (pyannote memerlukan `HF_TOKEN` dari akun Hugging Face gratis dan persetujuan syarat model) | `GET http://localhost:8000/health` menjawab `ready` setelah model termuat |
| 3. Cloudflare Tunnel | `cloudflared tunnel --url http://localhost:8000`; catat alamat `https://xxxx.trycloudflare.com` | `GET https://xxxx.trycloudflare.com/health` dari HP lewat jaringan seluler |
| 4. app_config | Ubah dua baris pada tabel `app_config`: `ai_http_url` (alamat https) dan `ai_ws_url` (alamat yang sama dengan awalan `wss://`) | Web memuat alamat baru tanpa deploy ulang |
| 5. Vercel | Hubungkan repositori GitHub; **Root Directory** `web`; framework Next.js; isi environment variable (13.2); production branch `main`; deploy | Halaman terbuka lewat domain production; alur daftar dan Beranda berjalan |

> **Saran (EN-01, Sprint 1).** Lakukan deploy **kerangka kosong** ke ketiga tempat lebih dulu: halaman sederhana di Vercel, satu tabel di Supabase, dan WebSocket backend yang membalas `ok` lewat tunnel. Masalah deploy, CORS, dan tunnel jadi ketahuan sebelum fitur dikembangkan (risiko R-02).

### 13.2 Environment variable

| Tempat | Variabel | Wajib | Keterangan |
|---|---|---|---|
| web | `NEXT_PUBLIC_SUPABASE_URL` | Ya | Alamat project Supabase |
| web | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Ya | Kunci publik (anon/publishable) sesuai yang tampil di dashboard |
| backend | `SUPABASE_URL` | Ya | Alamat project Supabase |
| backend | `SUPABASE_SERVICE_ROLE_KEY` | Ya | Kunci rahasia; tidak boleh masuk repositori atau frontend |
| backend | `HF_TOKEN` | Ya (sekali, saat mengunduh pyannote) | Token Hugging Face |
| backend | `MAX_SESSIONS` | Tidak (baku 3) | Batas sesi aktif (EN-03) |
| backend | `ALLOWED_ORIGINS` | Ya | Domain production Vercel, dipisah koma bila lebih dari satu; tidak memuat alamat preview |
| backend | `RECOVERY_PEPPER` | Ya untuk PL-07 (Rilis 3) | Rahasia acak panjang untuk HMAC kode pemulihan (6.5); tidak masuk repositori |
| backend | `YOLO_WEIGHTS`, `YOLO_MONEY_WEIGHTS` | Tidak | Jalur bobot model kustom TN-19 dan TN-18 (6.5); bobot baku `yolov8n.pt` bila kosong |
| backend | `CONF_THRESHOLD`, `NEAR_AREA_RATIO`, `MID_AREA_RATIO`, `ABSENT_S`, `WHISPER_MODEL`, `SPEAKER_MATCH_THRESHOLD`, `SESSION_CLUSTER_THRESHOLD` | Tidak | Parameter penyetelan (bagian 18.2) **[Keputusan implementasi]** |

Pembagian di atas membedakan variabel web dan backend. Variabel backend (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `HF_TOKEN`, `MAX_SESSIONS`, `ALLOWED_ORIGINS`, `RECOVERY_PEPPER`) tidak pernah ditaruh di Vercel; variabel Vercel hanya dua yang berawalan `NEXT_PUBLIC_`.

### 13.3 Daftar periksa saat dipakai

Dijalankan sebelum pengujian, UAT, atau penilaian (keputusan 6, bagian 17):

1. Laptop tersambung listrik, mode tidur dimatikan, internet stabil.
2. Backend dan tunnel berjalan; `/health` menjawab `ready` (bukan `loading`).
3. `app_config` berisi alamat tunnel terbaru (quick tunnel berganti alamat tiap dijalankan).
4. Batas login anonim sudah dinaikkan bila banyak orang mendaftar bersamaan.
5. Pengguna dibagi kelompok kecil bila tidak semua perlu aktif bersamaan (batas sesi aktif).
6. Satu uji cepat dari HP lewat jaringan seluler: daftar atau masuk, buka Mode Tunanetra, dan pastikan kalimat pertama dibacakan.

### 13.4 Kapasitas dan cadangan

Pengguna terdaftar 10 sampai 30 orang aman selama sesi aktif bersamaan dibatasi (NF-18). Angka awal 3 sesi dinaikkan setelah uji kapasitas pada 3, 5, dan 10 sesi, atau bila memakai GPU. Jika laptop tidak memungkinkan, cadangan adalah Hugging Face Spaces atau Modal; keduanya **perlu diverifikasi dulu** (biaya, batas CPU, dukungan WebSocket) sebelum dipakai (bagian 8.4). Bagian web dan Supabase tidak berubah; hanya alamat di `app_config` yang diganti. Bila hosting cadangan tidak gratis, pasang batas pengeluaran (NF-19).

### 13.5 Konfigurasi tunnel

Cloudflare Tunnel memberi laptop alamat HTTPS dan wss, sehingga halaman Vercel yang HTTPS dapat terhubung tanpa diblokir peramban (mixed content).

1. Jalankan backend di laptop, misalnya di port 8000.
2. Jalankan quick tunnel: `cloudflared tunnel --url http://localhost:8000`. Hasilnya alamat seperti `https://xxxx.trycloudflare.com`.
3. Salin alamat itu ke `app_config`: `ai_http_url` berisi alamat https; `ai_ws_url` berisi alamat yang sama dengan awalan `wss`.

Aturan yang harus dipenuhi:

- **CORS:** backend hanya mengizinkan domain production Vercel (`ALLOWED_ORIGINS`) untuk `/health`. Alamat preview deploy berubah tiap push, jadi jangan dimasukkan.
- **Cek Origin di WebSocket:** peramban tidak menerapkan CORS pada WebSocket, jadi backend sendiri yang menolak koneksi dari origin lain (kode penutup 4403).
- **Sifat quick tunnel:** dipakai untuk uji coba dan alamatnya berubah tiap dijalankan; kestabilan aliran frame kamera lewat quick tunnel belum teruji (R-02). Jika kurang stabil, pindah ke tunnel bernama (butuh akun Cloudflare dan domain).
- **Cara uji:** coba dari HP lewat jaringan seluler, bukan WiFi yang sama dengan laptop.

---

## 14. Pengujian dan kriteria penerimaan

### 14.1 Tabel pengujian

| Area | Skenario | Cara ukur | Lulus jika | Kebutuhan |
|---|---|---|---|---|
| Tunda tunanetra | Kamera mengirim frame sampai kalimat dibacakan | Catat waktu pada 30 percobaan | Rata-rata kurang dari 1 detik (target) | NF-01 |
| Tunda tunarungu | Ucapan sampai teks tampil | Catat waktu pada 20 percobaan | Rata-rata kurang dari 5 detik (target) | NF-02 |
| Akurasi deteksi | Video koridor dan jalan kampus | Bandingkan dengan pelabelan manual | Hasil dilaporkan beserta kasus gagal | NF-06 |
| Akurasi transkripsi | Rekaman kuliah dan diskusi | Hitung Word Error Rate terhadap transkrip manual | Hasil dilaporkan dan dibahas | NF-04 |
| Akurasi pemisahan pembicara | Rekaman diskusi 2 sampai 3 pembicara | Hitung Diarization Error Rate | Hasil dilaporkan beserta kasus gagal | NF-05 |
| Screen reader | Seluruh alur inti | Uji dengan TalkBack dan VoiceOver | Semua alur dapat diselesaikan | NF-08, NFR-01 |
| Aksesibilitas otomatis | Semua halaman | axe dan Lighthouse | Tanpa pelanggaran kritis WCAG 2.2 AA | NF-07, NF-09 |
| Daftar sekali | Daftar, tutup peramban, buka lagi | Uji manual | Langsung ke Beranda tanpa login | PL-01, PL-02 |
| Kapasitas | 3, 5, dan 10 sesi bersamaan | Pantau tunda dan penggunaan CPU | Sesi di atas batas menerima pesan `busy` | NF-18, EN-03 |
| Privasi | Hapus pembicara dan seluruh data | Cek tabel di Supabase | Baris terkait hilang | NF-11, NF-12, PL-04 |
| Hak akses | Dua akun; akun B membaca data akun A | Uji RLS | Ditolak atau kosong | NF-13 |
| Kondisi buruk | Gelap, gambar goyang, ruangan bising | Uji manual | Pesan yang tepat, tidak ada hasil menyesatkan | TN-07, TN-13 |
| Server mati | Matikan tunnel saat sesi | Uji manual | Pesan jelas dan sambung ulang | NF-16, PL-06 |
| Usability | Uji dengan pengguna sasaran (usulan skor SUS) | Wawancara dan kuesioner | Temuan dicatat dan masuk backlog | NFR-02 |
| Tunnel dan CORS | Buka web dari HP lewat jaringan seluler; coba `/health` dan WebSocket; lalu coba dari origin lain | Uji manual dan cek log backend | Domain Vercel terhubung, origin lain ditolak, tunnel putus menampilkan pesan jelas | NF-15 |
| Kunci rahasia | Cari kunci service role di repositori dan bundel web | Pemindaian teks | Tidak ditemukan | NF-14 |
| Kompatibilitas | Android (Chrome) dan iOS (Safari) | Uji lintas perangkat | Alur inti berjalan; keterbatasan dicatat | NF-17, SP-02 |

### 14.2 Level dan pendekatan pengujian

Selaras dengan strategi pengujian pada Bagian 3 (Bab Strategi Pengujian).

| Level | Pendekatan | Sasaran | Alat |
|---|---|---|---|
| Unit Test | White Box | `logic/` (posisi, jarak, bahaya, filter, kalimat), pembuang frame, pelacak pembicara, validasi pesan | pytest; Vitest untuk fungsi `lib/` **[Usulan]** |
| Integration Test | Grey Box | WebSocket dengan model tiruan (autentikasi, `busy`, urutan pesan), `/health`, RLS dengan dua akun, penghapusan data | pytest + klien WebSocket uji; Supabase proyek uji; Playwright untuk alur frontend ke backend |
| System Test | Black Box | Tunda NF-01 dan NF-02, kapasitas, kondisi buruk, server mati, lintas perangkat | Uji manual terukur, pencatat waktu; Playwright untuk alur otomatis |
| Aksesibilitas | Black Box + tinjauan | NF-07 sampai NF-09, alur dengan TalkBack dan VoiceOver | axe, Lighthouse, TalkBack, VoiceOver |
| UAT | Black Box bersama pengguna | Alur inti dan kejelasan suara (NF-10), usability | Skenario tugas, wawancara, kuesioner |

CI (EN-04) menjalankan lint, pemeriksaan tipe, build, serta pytest terhadap `logic/` dan `/health` dengan model tiruan, tanpa mengunduh bobot model dan tanpa `HF_TOKEN`. Pengujian yang memerlukan model asli (tunda, akurasi) dijalankan manual di laptop server.

### 14.3 Pelaksanaan UAT (NFR-02)

- **Putaran 1 (Sprint 4):** memvalidasi Rilis 1 bersama pengguna sasaran lewat ULD/PLD UNJ; Product Owner menerima atau menolak hasilnya.
- **Putaran 2 (Sprint 5):** menuntaskan NFR-02 untuk fitur Rilis 2 dan 3 yang selesai, serta menutup catatan masukan putaran 1.
- Temuan dicatat sebagai issue, dipetakan ke ID kebutuhan, dan masuk Product Backlog.

### 14.4 Kriteria penerimaan Rilis

| Rilis | Syarat |
|---|---|
| Rilis 1 | Seluruh 18 kebutuhan Inti memenuhi kriteria penerimaan (bagian 6); NF-01 dan NF-02 tercapai atau deviasinya dilaporkan dengan keputusan Product Owner; NFR-01 lulus; UAT putaran 1 diterima |
| Rilis 2 | 11 kebutuhan Lanjutan memenuhi kriteria penerimaan; SP-02 terdokumentasi dan fallback getaran berjalan |
| Rilis 3 | Item Opsional yang dikerjakan memenuhi kriteria penerimaan; item yang tidak sempat dipotong lebih dulu lewat Product Backlog |

### 14.5 Rencana validasi (Tabel 2.2 Bagian 2)

Kebutuhan belum dikonfirmasi langsung oleh pengguna; validasi berikut masih rencana dan bergantung pada ketersediaan pengguna lewat ULD/PLD.

| Kegiatan | Peserta | Waktu | Keluaran |
|---|---|---|---|
| Penelusuran tiap kebutuhan ke sumber dan matriks keterlacakan (bagian 23) | Product Owner dan Scrum Master | Penyusunan Bagian 2 | Matriks keterlacakan; kebutuhan tanpa sumber, story, atau backlog ditandai |
| Tinjauan pada Sprint Review | Dosen pengampu dan seluruh tim Scrum | Setiap Sprint | Catatan umpan balik dan perubahan Product Backlog |
| Uji screen reader (TalkBack dan VoiceOver), NFR-01 | QA Tester dan Frontend Developer | Sprint 4 | Hasil uji dan daftar perbaikan aksesibilitas |
| User Acceptance Test, NFR-02 (14.3) | Pengguna sasaran melalui ULD/PLD UNJ; Product Owner menerima atau menolak | Sprint 4 (Rilis 1) dan Sprint 5 | Catatan UAT dan keputusan Product Owner |

---

## 15. Risiko dan mitigasi

### 15.1 Risiko awal (Tabel 2.10 Bagian 2)

| ID | Risiko | Dampak | Mitigasi di PRD ini |
|---|---|---|---|
| R-01 | Dukungan Vibration API di peramban iOS belum dipastikan | Getaran mungkin tidak berfungsi di iOS; berdampak pada TN-12, TR-06, dan opsi getaran di PL-04 | Spike SP-02 (Sprint 2); peringatan visual atau suara sebagai pengganti sehingga getaran bukan satu-satunya peringatan (bagian 19.5) |
| R-02 | Quick tunnel belum teruji | Koneksi atau alamat server tidak stabil dan memutus WebSocket; berdampak pada TN-01, TR-01, PL-06 | Uji stabilitas sejak Sprint 1 bersama EN-01; alamat di `app_config`; status server (PL-06); pesan jelas dan sambung ulang otomatis (NF-16, bagian 11.3 dan 19.7) |
| R-03 | Batas login anonim per IP | Pendaftaran ditolak bila banyak pengguna memakai jaringan yang sama; berdampak pada PL-01, PL-02 | EN-03; uji dengan 10 sampai 30 pengguna; naikkan batas atau daftar bergantian; kode pemulihan (PL-07); batas sesi awal 3 dinaikkan setelah uji kapasitas (NF-18) |
| R-04 | Laptop sebagai server | Server berhenti bila laptop mati, tidur, atau koneksi putus; berdampak pada seluruh fitur AI | Daftar periksa (13.3); jadwalkan sesi uji, jaga laptop tersambung daya; batasi kapasitas (NF-18); ketersediaan 24 jam tidak dijamin, sehingga pesan "tidak tersedia" ditampilkan (NF-16); cadangan ASR sesuai keputusan 5 |
| R-05 | Whisper + pyannote berat | Target tunda di bawah 5 detik pada Mode Tunarungu bisa tidak tercapai; berdampak pada TR-01, TR-02, TR-05 | Spike SP-01 (Sprint 1); model lebih ringan (`tiny`/`base`) atau potongan audio lebih pendek; anggaran tunda (bagian 8.5 dan 8.6) |
| R-06 | Akurasi deteksi turun di kondisi buruk | Objek berbahaya bisa terlewat atau salah dikenali; berdampak pada TN-01 sampai TN-07 | Ambang 50% (TN-07); peringatan kondisi kamera (TN-13); pengujian lapangan (NF-06) |
| R-07 | Kebisingan dan suara tumpang tindih | Transkrip dan label pembicara kurang tepat; berdampak pada TR-01, TR-02 | Label umum "Pembicara n" untuk pembicara tak terdaftar; pengujian di ruang kelas nyata (NF-04, NF-05) |
| R-08 | Privasi data suara | Data suara bersifat pribadi; kebocoran melanggar privasi | Hanya teks dan voiceprint yang disimpan, audio tidak; persetujuan (TR-04); RLS (NF-13); opsi hapus (PL-04, PL-05); tanpa pengenalan wajah |

### 15.2 Risiko tambahan dari PRD v1.0

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Hasil AI salah dan pengguna terlalu percaya | Pengguna mengambil keputusan keliru | Diposisikan sebagai alat bantu pelengkap tongkat atau pendamping; ambang keyakinan; pesan "Gambar kurang jelas"; uji bersama pengguna |
| Hosting cadangan tidak gratis | Biaya tak terduga | Verifikasi dulu; pasang batas pengeluaran |
| Akun anonim hilang bila data peramban dihapus atau perangkat diganti | Riwayat hilang | Beri tahu pengguna saat daftar; kode pemulihan (PL-07, Rilis 3) |
| HP panas atau boros baterai | Pemakaian singkat | `FPS` rendah; mode hemat baterai dan data (TN-14); Wake Lock hanya saat sesi aktif |
| Waktu dan tenaga tim terbatas | Fitur tidak selesai | Rilis bertahap; prioritas lewat Product Backlog; fitur Opsional dipotong lebih dulu |
| Ucapan pihak yang belum menyetujui masuk transkrip | Isu privasi pihak ketiga | Transkrip hanya dapat diakses pemilik sesi; dibahas dalam pernyataan privasi dan uji pengguna |
| Beban AI dan Backend terpusat pada satu orang | Item yang melibatkan Tim AI atau Tim Backend mencapai 144 dari 186 SP (sekitar 77%), padahal peran Backend dan AI satu orang; keterlambatan di sini menahan banyak item | Anggota lain berpasangan (pair) pada item lintas fungsi; Sprint 4 (14 SP) sebagai penyangga; velocity Sprint 1 dipakai memeriksa kewajaran beban; Product Owner menggeser item bukan prasyarat teknis bila beban melebihi velocity |
| Sprint 1 terlalu berat (15 item, 67 SP) | Velocity belum diketahui saat beban terbesar dikerjakan | SP-01 dikerjakan paling awal; velocity nyata Sprint 1 dipakai mengatur Sprint berikutnya; item prioritas terendah yang bukan prasyarat teknis digeser ke Sprint 2 |
| Pengguna sasaran sulit dijadwalkan untuk UAT | NFR-02 tertunda dan Rilis 1 tidak tervalidasi tepat waktu | Koordinasi dengan ULD/PLD UNJ dimulai sejak Sprint 3; jadwal dua putaran UAT dipastikan sebelum Sprint 4; daftar periksa 13.3 dijalankan sebelum tiap sesi UAT |

---

## 16. Rencana rilis, Sprint, dan Product Backlog

### 16.1 Rilis

| Rilis | Isi | Item |
|---|---|---|
| Rilis 1 (Inti) | PL-01, PL-02, PL-03, PL-04, PL-06; TN-01 sampai TN-08 dan TN-20; TR-01, TR-02, TR-03, TR-07 | 18 kebutuhan |
| Rilis 2 (Lanjutan) | TR-04, TR-05, TR-06, PL-05; TN-09 sampai TN-15 | 11 kebutuhan |
| Rilis 3 (Opsional) | TN-16 sampai TN-19, TR-08, PL-07 (termasuk mode offline TN-17) | 6 kebutuhan |

### 16.2 Rencana Sprint (Tabel 3.9 Bagian 2)

| Sprint | SP | Sprint Goal | Isi | Rilis |
|---|---|---|---|---|
| Sprint 1 | 67 | Menyiapkan kerangka aplikasi, lingkungan deploy, basis data beserta RLS, pembatasan sesi, dan CI, serta menguji kelayakan Whisper + pyannote. Pengguna dapat mendaftar anonim, dikenali kembali pada perangkat yang sama, mengelola profil, mengatur aksesibilitas dan privasi, serta melihat status server AI. Kamera mengenali objek real-time dengan posisi dan jarak, dibacakan lewat suara bahasa Indonesia, dan Mode Tunarungu mulai mengubah percakapan menjadi teks | PL-01, PL-02, PL-03, PL-04, PL-06, TN-01, TN-02, TN-03, TN-05, TR-01, EN-01, EN-02, EN-03, EN-04, SP-01 | Rilis 1 |
| Sprint 2 | 36 | Mode Tunanetra mengutamakan peringatan bahaya, mencegah pembacaan berulang, hanya menyampaikan hasil yang meyakinkan, dan dapat dipakai bersama screen reader dengan riwayat kalimat tersimpan. Mode Tunarungu menampilkan teks berlabel pembicara berkontras tinggi dan menyimpan riwayat sesi. Perilaku getaran di iOS diuji | TN-04, TN-06, TN-07, TN-08, TN-20, TR-02, TR-03, TR-07, SP-02 | Rilis 1 |
| Sprint 3 | 33 | Melengkapi fitur lanjutan tahap pertama: pengelolaan dan penghapusan riwayat data suara, pencarian objek spesifik, pembacaan teks (OCR), deskripsi ringkas lingkungan, getaran pendamping peringatan bahaya, serta pendaftaran dan penamaan pembicara pada Mode Tunarungu | PL-05, TN-09, TN-10, TN-11, TN-12, TR-04, TR-05 | Rilis 2 |
| Sprint 4 | 14 | Melengkapi fitur lanjutan tahap kedua: deteksi kualitas kamera, mode hemat baterai dan data, umpan balik kesalahan deteksi, serta getaran dan sorotan visual saat nama pengguna disebut; antarmuka utama diuji dengan screen reader; UAT putaran 1 bersama pengguna sasaran melalui ULD/PLD UNJ dan Product Owner menerima atau menolak hasilnya | TN-13, TN-14, TN-15, TR-06, NFR-01, NFR-02 (putaran 1) | Rilis 2 (UAT Rilis 1) |
| Sprint 5 | 36 | Melengkapi fitur opsional: kode pemulihan akun, tombol darurat, mode offline, pengenalan uang kertas, deteksi objek lokal, serta salin dan ekspor transkrip; UAT putaran 2 | PL-07, TN-16, TN-17, TN-18, TN-19, TR-08, NFR-02 (putaran 2) | Rilis 3 |
| **Total** | **186** | | **43 item** | |

> Story Point NFR-02 (5 SP) dihitung pada Sprint 5, mengikuti Tabel 3.8 dan 3.10. Putaran 1 di Sprint 4 tidak menambah SP.

Tanggal pelaksanaan setiap Sprint ditetapkan pada Roadmap Proyek (Bagian 3, subbab 3.1) dan sengaja tidak diulang di PRD ini.

Ringkasan siap pakai untuk agen pengodean (item, berkas, langkah manusia, kriteria selesai per Sprint) digabung di bagian 25.

### 16.3 Urutan membangun yang disarankan

Urutan ini menyusun pekerjaan di dalam Sprint berdasarkan ketergantungan teknis, tanpa mengubah item dan Sprint di atas.

| Sprint | Urutan |
|---|---|
| 1 | (1) EN-01 kerangka kosong ke Vercel, Supabase, backend + tunnel; (2) EN-02 migrasi dan RLS, EN-04 CI, EN-03 batas sesi; (3) PL-01, PL-02, PL-03, PL-04, PL-06 (Daftar, Beranda, Profil, Pengaturan, status server); (4) SP-01 benchmark paralel oleh Tim AI; (5) TN-01, TN-02, TN-03, TN-05 jalur kamera sampai suara; (6) TR-01 transkripsi (tampilan sederhana) |
| 2 | TN-04, TN-06, TN-07 di `logic/`; TN-08 antarmuka aksesibel dan perintah suara; TN-20 transkrip tunanetra; TR-02 pemisahan pembicara; TR-03 tampilan teks; TR-07 riwayat transkrip; SP-02 spike getaran iOS |
| 3 | PL-05 riwayat data suara; TN-09, TN-10, TN-11, TN-12; TR-04 pendaftaran pembicara (`POST /api/speakers/enroll`) lalu TR-05 pencocokan |
| 4 | TN-13, TN-14, TN-15, TR-06; NFR-01 pengujian screen reader; UAT putaran 1; perbaikan temuan |
| 5 | PL-07 (migrasi `003`), TN-16 (migrasi `002`), TN-17, TN-18, TN-19, TR-08; UAT putaran 2 |

### 16.4 Jadwal 13 minggu (Bagian 3 subbab 3.1 dan 3.2)

Durasi Sprint 2 minggu, 5 Sprint, ditambah 1 minggu persiapan dan 2 minggu stabilisasi. Tanggal kalender ditentukan saat Sprint Planning pertama menyesuaikan jadwal semester. Tabel ini tidak mengubah item, Sprint, atau SP.

| Fase | Minggu | Keluaran | Rilis |
|---|---|---|---|
| Pra-Sprint | 1 | Tim, lingkungan kerja, dan backlog Sprint 1 siap | |
| Sprint 1 | 2 sampai 3 | Fondasi teknis dan alur inti | |
| Sprint 2 | 4 sampai 5 | Mode Tunanetra aman dan tidak berulang; Mode Tunarungu berlabel | Rilis 1 (akhir Minggu 5) |
| Sprint 3 | 6 sampai 7 | Fitur lanjutan tahap pertama | |
| Sprint 4 | 8 sampai 9 | Fitur lanjutan tahap kedua, uji screen reader, UAT putaran 1 | Rilis 2 (akhir Minggu 9) |
| Sprint 5 | 10 sampai 11 | Fitur opsional, UAT putaran 2 | Rilis 3 (akhir Minggu 11) |
| Stabilisasi dan deploy final | 12 sampai 13 | Perbaikan sisa kesalahan, deploy produksi | Go-live (akhir Minggu 13) |

Proyek dapat berlanjut melebihi semester untuk Rilis 3 dan perawatan.

---

## 17. Keputusan atas pertanyaan terbuka

Sama dengan Tabel 2.8 Bagian 2. Keputusan bersifat awal dan dapat ditinjau ulang lewat Product Backlog.

| No | Pertanyaan (PRD v1.0) | Keputusan | Dampak pada rancangan | ID terdampak |
|---|---|---|---|---|
| 1 | Apakah transkrip tunanetra berarti riwayat kalimat yang dibacakan sistem? | **Ya.** Riwayat kalimat lengkap dengan waktu dan tanda bahaya, dibuka per sesi | Halaman `/tunanetra/transkrip`, tabel `detection_logs`, masuk Rilis 1 | TN-20, TN-15 |
| 2 | Bagaimana suara disimpan? | Hanya teks transkrip dan voiceprint. Audio mentah tidak disimpan; sampel 10 sampai 30 detik diolah menjadi voiceprint lalu dibuang | Tidak ada tabel atau kolom audio; bagian 12.2 | TR-04, TR-05, PL-05, NF-11, NF-12 |
| 3 | Apakah kode pemulihan akun (PL-07) masuk rilis pertama? | **Tidak.** PL-07 tetap Opsional Rilis 3; pengguna diberi tahu bahwa akun hilang bila data peramban dihapus atau perangkat diganti | Migrasi `003` terpisah; pemberitahuan saat daftar | PL-07, PL-01 |
| 4 | Berapa batas sesi aktif yang realistis di laptop? | Batas awal 3 sesi aktif (`MAX_SESSIONS`), dinaikkan setelah uji kapasitas pada 3, 5, dan 10 sesi atau bila memakai GPU | `core/session_limit.py`; pesan `busy` | NF-18, NF-01, NF-02 |
| 5 | Jika Whisper dan pyannote terlalu berat, apakah Rilis 1 boleh memakai pengenalan suara bawaan peramban (Web Speech API)? | Boleh sebagai cadangan sementara **hanya jika** spike benchmark menunjukkan Whisper dan pyannote tidak memenuhi target tunda. Transkrip tampil tanpa label pembicara terdaftar dan pengguna diberi tahu. Keputusan dikonfirmasi Maulana setelah benchmark; WER wajib dilaporkan; perlu diperiksa apakah audio dikirim keluar | Kemungkinan jalur klien tanpa WebSocket Tunarungu; tidak dibangun kecuali SP-01 memicunya | TR-01, TR-02, NF-02, NF-04 |
| 6 | Apakah aplikasi harus aktif 24 jam? | **Tidak.** Cukup aktif saat pengujian, UAT, dan penilaian, dengan daftar periksa operasional (13.3); pesan "tidak tersedia" tetap jelas | Status server (PL-06) | PL-06, NF-16, NF-19 |

---

## 18. Logika inti dan parameter

Penentuan posisi, jarak, bahaya, filter pengulangan, dan penyusunan kalimat adalah **logika program yang dirancang tim, bukan bagian dari model YOLO** (DFD Level 1 proses 2.0, Bagian 2). Fungsi-fungsi ini harus murni (tanpa pemanggilan model atau jaringan) agar dapat diuji sebagai White Box (bagian 14). Kode referensi yang sudah diuji ada di Lampiran C.

### 18.1 Pipeline Mode Tunanetra (DFD Level 1 proses 2.0)

| Langkah | Pengolahan | Berkas | Kebutuhan |
|---|---|---|---|
| 2.1 Terima dan verifikasi | Verifikasi token; cek batas sesi (busy); simpan hanya frame terbaru | `ws/tunanetra.py`, `core/auth.py`, `core/session_limit.py` | PL-06, NF-03 |
| 2.2 Deteksi YOLO | Model dimuat sekali; deteksi objek pada frame terbaru (label, keyakinan, kotak) | `services/yolo_detector.py` | TN-01 |
| 2.3 Saring ambang | Buang objek dengan keyakinan di bawah ambang (baku 0,5); bila mayoritas meragukan siapkan pesan "Gambar kurang jelas" | `ws/tunanetra.py` | TN-07 |
| 2.4 Posisi dan jarak | Posisi dari letak kotak (kiri, tengah, kanan); jarak dari proporsi luas kotak | `logic/posisi_jarak.py` | TN-02, TN-03 |
| 2.5 Prioritas bahaya | Tandai bahaya, urutkan bahaya dulu, lalu yang dekat, lalu keyakinan tertinggi | `logic/prioritas_bahaya.py` | TN-04 |
| 2.6 Filter pengulangan | Buang objek yang sama sampai posisi atau jaraknya berubah atau muncul kembali | `logic/filter_ulang.py` | TN-06 |
| 2.7 Susun kalimat dan simpan | Susun kalimat Indonesia, kirim `detections`, simpan ke `detection_logs` | `logic/kalimat_id.py`, `core/supabase_client.py` | TN-05, TN-20 |

Pembuangan frame lama pada langkah 2.1 menjaga tunda tetap rendah: bila frame dibiarkan menumpuk, hasil yang dibacakan tidak lagi sesuai kondisi sekitar. Kategori posisi dan jarak sengaja kasar agar kalimat singkat dan mudah dipahami lewat suara.

### 18.2 Parameter dan nilai baku

Nilai baku adalah titik awal. Semua parameter dibaca dari `core/config.py` (environment variable atau nilai baku) sehingga dapat disetel tanpa mengubah kode.

| Parameter | Nilai baku | Rentang | Keterangan |
|---|---|---|---|
| `CONF_THRESHOLD` | 0,5 | 0,3 sampai 0,6 | Ambang keyakinan TN-07 (rentang 0,3 sampai 0,6 sesuai catatan Bagian 2 subbab 2.4); disetel ulang berdasarkan NF-06 |
| `FPS` (klien) | 3 | 2 sampai 5 | Frame per detik (NF-03); mode hemat: 2 |
| `FRAME_WIDTH` (klien) | 480 px | 320 sampai 480 | Lebar gambar yang dikirim; tinggi mengikuti rasio; mode hemat: 320 |
| `JPEG_QUALITY` (klien) | 0,6 | 0,5 sampai 0,8 | Kualitas kompresi; mode hemat: 0,5 |
| `NEAR_AREA_RATIO` | 0,20 | | Luas kotak per luas frame untuk "dekat" [Usulan] |
| `MID_AREA_RATIO` | 0,05 | | Batas bawah "sedang" [Usulan] |
| `ABSENT_S` | 3 detik | 2 sampai 10 | Objek dianggap baru muncul bila tidak terlihat selama ini |
| `MAX_ITEMS_PER_SENTENCE` | 3 | 1 sampai 5 | Objek maksimum dalam satu kalimat |
| `UNCLEAR_COOLDOWN_S` | 10 detik | 5 sampai 30 | Jeda minimum antar pesan "Gambar kurang jelas" |
| `MAX_SESSIONS` | 3 | 1 sampai 10 | Batas sesi aktif (usulan awal 3; naik setelah uji kapasitas) |
| `CHUNK_SECONDS` | 3 | 2 sampai 5 | Durasi potongan audio Mode Tunarungu |
| `SAMPLE_RATE` | 16000 Hz | tetap | Laju sampel audio |
| `WHISPER_MODEL` | `base` | `tiny`, `base`, `small` | Ukuran model; ditetapkan lewat SP-01 |
| `SPEAKER_MATCH_THRESHOLD` | 0,70 | 0,5 sampai 0,9 | Kemiripan kosinus untuk pencocokan voiceprint terdaftar [Usulan, diuji] |
| `SESSION_CLUSTER_THRESHOLD` | 0,65 | 0,5 sampai 0,9 | Kemiripan kosinus untuk menyamakan pembicara tak terdaftar dalam satu sesi [Usulan, diuji] |
| `MIN_SEGMENT_S` | 0,8 detik | | Segmen lebih pendek tidak diberi embedding; mewarisi pembicara sebelumnya |
| `BRIGHTNESS_MIN` | 40 | 0 sampai 255 | Rata-rata kecerahan di bawah ini dianggap gelap (TN-13) [Usulan] |
| `BLUR_VAR_MIN` | 60 | | Varians Laplacian di bawah ini dianggap buram (TN-13) [Usulan] |
| `COVERED_STD_MAX` | 8 | | Simpangan baku piksel di bawah ini dianggap tertutup (TN-13) [Usulan] |

### 18.3 Aturan bahaya

Sebuah objek ditandai **bahaya** bila memenuhi salah satu:

1. Label termasuk kendaraan (`bicycle`, `car`, `motorcycle`, `bus`, `truck`, `train`) **dan** jarak `dekat` atau `sedang`.
2. Jarak `dekat` **dan** posisi `tengah` (objek apa pun di jalur depan).

Pengurutan: bahaya lebih dulu; lalu jarak (dekat, sedang, jauh); lalu keyakinan tertinggi.

### 18.4 Aturan kalimat

- Objek bahaya: `Awas, ada {objek} di {posisi}, {jarak}.` Contoh: "Awas, ada motor di kiri, dekat."
- Objek biasa: `Ada {objek} di {posisi}, {jarak}.` Contoh: "Ada kursi di kanan, jauh."
- Gabungan: objek bahaya dalam satu klausa dipisahkan titik koma; objek biasa menyusul dengan awalan "Juga ada". Maksimum `MAX_ITEMS_PER_SENTENCE` objek.
- Nama objek memakai peta label COCO ke bahasa Indonesia (Lampiran A); label yang tidak ada di peta dibacakan apa adanya.
- Bahaya selalu `speak = true` dan memotong antrean suara di klien; kalimat biasa masuk antrean dan dibuang bila antrean lebih dari 2 kalimat (klien selalu mengutamakan yang terbaru).
- Bila `target_label` aktif (TN-09), kalimat hanya memuat objek target (dengan arah), ditambah objek bahaya.

### 18.5 Peringatan kondisi kamera (TN-13, Rilis 2)

Dihitung di server pada frame (diperkecil ke skala abu-abu) dengan OpenCV, sebelum YOLO, tidak lebih dari sekali per detik:

| Kondisi | Deteksi | Kode `notice` | Kalimat dibacakan |
|---|---|---|---|
| Gelap | rata-rata kecerahan di bawah `BRIGHTNESS_MIN` | `low_light` | "Kamera terlalu gelap." |
| Buram | varians Laplacian di bawah `BLUR_VAR_MIN` | `blurry` | "Gambar buram, tahan ponsel lebih stabil." |
| Tertutup | simpangan baku piksel di bawah `COVERED_STD_MAX` | `covered` | "Kamera tampaknya tertutup." |

Peringatan memakai jeda `UNCLEAR_COOLDOWN_S` agar tidak berulang.

### 18.6 Pipeline Mode Tunarungu (DFD Level 1 proses 3.0)

| Langkah | Pengolahan | Berkas | Kebutuhan |
|---|---|---|---|
| 3.1 Terima dan verifikasi | Verifikasi token, cek batas sesi; potongan audio 2 sampai 5 detik diteruskan | `ws/tunarungu.py` | TR-01, PL-06 |
| 3.2 Suara ke teks | Whisper (bahasa `id`) mengubah audio menjadi teks beserta waktu | `services/whisper_stt.py` | TR-01 |
| 3.3 Pisahkan pembicara | pyannote menentukan kapan tiap pembicara berbicara | `services/diarization.py` | TR-02 |
| 3.4 Cocokkan voiceprint | Embedding segmen dibandingkan dengan voiceprint terdaftar; cocok diberi nama, tidak cocok diberi "Pembicara n" | `services/voiceprint.py` | TR-02, TR-05 |
| 3.5 Deteksi nama pengguna | Teks dicek terhadap `display_name` dan kata kunci peringatan | `ws/tunarungu.py` | TR-06 |
| 3.6 Simpan dan kirim | Kirim `transcript`, simpan `transcript_lines`, **buang audio** | `core/supabase_client.py` | TR-03, TR-07 |

Jalur teks (3.2) dan jalur pembicara (3.3 sampai 3.4) berjalan bersamaan pada potongan yang sama, lalu hasilnya digabung pada 3.6.

**Penanganan teks.**

- Audio diterima sebagai PCM 16-bit 16 kHz mono; dikonversi ke `float32` untuk Whisper. Pustaka Whisper dijalankan dengan `language="id"`, `beam_size=1` (kecepatan), `vad_filter=True`, dan `condition_on_previous_text=False` (mencegah galat menjalar antar potongan) **[Keputusan implementasi]**.
- Segmen dengan `no_speech_prob` di atas 0,6, teks kosong, atau teks yang hanya berisi frasa halusinasi Whisper yang diketahui (misalnya ucapan penutup video) dibuang.
- Potongan audio yang berdekatan dapat memotong kata; server mempertahankan ekor 0,5 detik dari potongan sebelumnya sebagai konteks dan membuang teks yang tumpang tindih.

**Pelacak pembicara sesi.**

1. Untuk setiap segmen berdurasi `MIN_SEGMENT_S` atau lebih, hitung embedding.
2. Bandingkan dengan voiceprint terdaftar milik pengguna (kemiripan kosinus). Bila terbaik di atas `SPEAKER_MATCH_THRESHOLD`: pakai nama dan `speaker_id` terdaftar.
3. Bila tidak: bandingkan dengan pusat klaster pembicara tak terdaftar pada sesi ini. Bila di atas `SESSION_CLUSTER_THRESHOLD`: pakai "Pembicara n" yang sudah ada dan perbarui pusat klaster (rata-rata berjalan); bila tidak, buat klaster baru dengan nomor berikutnya.
4. Segmen yang lebih pendek dari `MIN_SEGMENT_S` mewarisi pembicara segmen sebelumnya.
5. Ucapan tumpang tindih tidak ditangani (keterbatasan yang diterima pada Rilis 1 dan dicatat pada pengujian, NF-05).

**Deteksi nama dan peringatan (TR-06).** Teks dan `display_name` dinormalisasi (huruf kecil, tanpa tanda baca). `user_called = true` bila setiap kata nama pengguna muncul sebagai kata utuh dalam teks, atau bila salah satu kata kunci peringatan muncul (`awas`, `darurat`, `kebakaran`, `bahaya`, `tolong`). Daftar kata kunci disimpan di `core/config.py` agar dapat ditambah.

---

## 19. Spesifikasi antarmuka dan aksesibilitas

Rancangan visual final (wireframe dan mockup) adalah tanggung jawab UI/UX (Revani). Bagian ini menetapkan **aturan yang tidak boleh dilanggar** oleh rancangan dan kode, serta nilai awal yang sudah diperiksa rasio kontrasnya.

### 19.1 Aturan wajib

| Aspek | Aturan | Sumber |
|---|---|---|
| Standar | WCAG 2.2 level AA | NF-07 |
| Target sentuh | Semua tombol dan kontrol minimal 48 x 48 px; tombol utama (Mulai/Berhenti, tiga tombol Beranda) tinggi minimal 72 px | NF-09 |
| Kontras teks | Minimal 4,5:1 (teks normal); minimal 3:1 untuk komponen antarmuka dan teks besar | NF-09 |
| Fokus | Indikator fokus terlihat jelas (garis 3 px, jarak 2 px) di semua elemen interaktif; urutan fokus mengikuti urutan baca | NF-09 |
| Heading | Satu `h1` per halaman; hierarki heading tidak melompat | NF-09 |
| Bahasa | `<html lang="id">`; seluruh teks bahasa Indonesia | NF-07 |
| Label | Setiap kontrol punya nama yang dapat dibaca pembaca layar (`aria-label` atau label terlihat) | NF-08 |
| Area dinamis | Kalimat deteksi, teks transkrip, dan status server berada di wilayah `aria-live` | NF-08 |
| Warna | Warna bukan satu-satunya penanda (label pembicara = ikon + teks + warna) | WCAG 1.4.1 |
| Gerak | Hormati `prefers-reduced-motion`; tanpa animasi berkedip | WCAG 2.3.1 |
| Zoom | Isi tetap terbaca pada pembesaran teks sampai 200% tanpa gulir horizontal | WCAG 1.4.4, 1.4.10 |

### 19.2 Token desain awal (tema gelap kontras tinggi sebagai baku)

Rasio kontras di bawah sudah dihitung (rumus luminans relatif WCAG).

| Token | Nilai | Dipakai untuk | Kontras |
|---|---|---|---|
| `--bg` | `#0B1220` | Latar halaman | |
| `--surface` | `#162033` | Kartu, area transkrip | |
| `--text` | `#F8FAFC` | Teks utama | 17,9:1 pada `--bg` |
| `--text-muted` | `#CBD5E1` | Teks sekunder | 12,6:1 pada `--bg`; 11,0:1 pada `--surface` |
| `--primary` | `#FACC15` | Latar tombol utama | teks `#0B1220` di atasnya 12,2:1 |
| `--focus` | `#FDE047` | Cincin fokus | 14,2:1 pada `--bg` |
| `--danger` | `#FCA5A5` | Peringatan bahaya | 9,9:1 pada `--bg` |
| `--success` | `#86EFAC` | Status siap | 13,3:1 pada `--bg` |

Warna pembicara (Mode Tunarungu), selalu disertai ikon bernomor dan teks label:

| Pembicara | Warna | Kontras pada `--surface` |
|---|---|---|
| 1 | `#7DB7FF` (biru) | 7,8:1 |
| 2 | `#FBBF24` (kuning) | 9,8:1 |
| 3 | `#4ADE80` (hijau) | 9,4:1 |
| 4 | `#F9A8D4` (merah muda) | 9,0:1 |
| 5 | `#C4B5FD` (ungu) | 8,8:1 |
| 6 dan seterusnya | `#FDBA74` (jingga), lalu ulangi dari awal | 9,7:1 |

Tema terang (mengikuti `prefers-color-scheme: light`): latar `#FFFFFF`, teks `#0F172A` (17,9:1), teks sekunder `#334155` (10,4:1), tombol utama latar `#1D4ED8` dengan teks putih (6,7:1), bahaya `#B91C1C` (6,5:1).

Tipografi: huruf sans-serif sistem; ukuran dasar 18 px; transkrip Mode Tunarungu = 18 px x `font_scale` (baku 1,25; rentang 1,0 sampai 2,0); tinggi baris 1,5. Tata letak mobile-first (lebar 360 sampai 430 px), satu kolom, dapat dipakai dalam orientasi potret maupun lanskap.

### 19.3 Komponen utama

| Komponen | Perilaku |
|---|---|
| `BigButton` | Tombol besar dengan teks jelas; status `disabled` memberi `aria-disabled` dan alasan; tekan menghasilkan umpan balik suara pendek |
| `CameraView` | Menampilkan pratinjau kamera, `aria-hidden="true"`; mengelola elemen `video` dan kanvas pengecil; tidak menampilkan kotak deteksi (tidak berguna bagi pengguna tunanetra) |
| `TranscriptLine` | Satu ucapan: ikon dan `SpeakerLabel`, teks, waktu relatif; `user_called` memberi bingkai tebal dan teks "Nama Anda disebut" |
| `SpeakerLabel` | Ikon bernomor + teks label + warna dari `lib/palette.ts` |
| `ServerStatus` | `aria-live="polite"`; empat status (menyiapkan, siap, penuh, tidak tersedia) dengan ikon, teks, dan tombol Coba lagi bila perlu |
| `PageShell` | Menyediakan `h1`, tombol "Kembali ke Beranda", dan wilayah `aria-live` |
| `ConfirmDialog` | `role="alertdialog"`; fokus berpindah ke dialog dan kembali ke pemicu setelah ditutup; teks dibacakan; tombol Batal adalah fokus awal untuk aksi menghapus |

### 19.4 Suara (`useSpeech`, `lib/tts.ts`)

- Memakai `window.speechSynthesis` dengan `SpeechSynthesisUtterance`, `lang = "id-ID"`, `rate` dan `volume` dari `settings`.
- Pilih suara bahasa `id-ID` bila ada; bila tidak, pakai suara baku dan tampilkan keterangan (TN-05).
- `speak(text, { interrupt })`: bila `interrupt` (bahaya), panggil `speechSynthesis.cancel()` lalu bacakan; selain itu masukkan ke antrean dengan panjang maksimum 2 (yang paling lama dibuang).
- Peramban iOS mensyaratkan suara pertama dipicu gestur pengguna: bacakan kalimat singkat ("Mulai mendeteksi") di dalam penanganan tekan tombol Mulai untuk membuka kunci suara.
- Semua pesan sistem (status server, galat, izin ditolak) dibacakan lewat fungsi yang sama.

### 19.5 Getaran (`useVibrate`)

- Memakai `navigator.vibrate(pattern)` bila tersedia dan `vibration_enabled = true`. Pola: bahaya (TN-12) `[200, 100, 200]`; nama disebut (TR-06) `[300, 150, 300, 150, 300]`.
- Dukungan di iOS belum dipastikan (R-01, SP-02). Bila tidak tersedia, jangan menampilkan galat; sampaikan peringatan lewat suara (Mode Tunanetra) atau sorotan visual (Mode Tunarungu), dan tampilkan keterangan di /pengaturan.

### 19.6 Pengambilan media

**Kamera (`useCamera`).** `getUserMedia({ video: { facingMode: "environment", width: { ideal: 640 }, height: { ideal: 480 } }, audio: false })`. Loop pengambilan gambar memakai kanvas luar layar: gambar diperkecil ke `FRAME_WIDTH`, dikodekan JPEG dengan `JPEG_QUALITY`, dikirim tiap `1000 / FPS` ms. **Tekanan balik:** bila `WebSocket.bufferedAmount` melebihi ambang (misalnya 200 KB), lewati pengiriman frame itu. Minta `Screen Wake Lock` (bila tersedia) agar layar tidak mati saat sesi berjalan.

**Mikrofon (`useMicrophone`).** `getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true } })`, diproses oleh `AudioWorklet` (`public/worklets/pcm-processor.js`) yang menurunkan laju ke 16 kHz, mengubah ke PCM 16-bit, dan mengumpulkan potongan `CHUNK_SECONDS` detik sebelum dikirim sebagai pesan `audio`. **[Keputusan implementasi]** Pendekatan ini dipilih agar tidak bergantung pada format yang berbeda-beda antarperamban (peramban iOS tidak menghasilkan format yang sama dengan Android pada `MediaRecorder`), sehingga server selalu menerima PCM yang seragam.

### 19.7 Klien WebSocket (`useAiSocket`)

- Membuka `ai_ws_url` + `/ws/tunanetra` atau `/ws/tunarungu` (dibaca dari `app_config`).
- Urutan: buka, kirim `auth` (token dari `supabase.auth.getSession()`), kirim `start`, tunggu `ready`, baru kirim data. Pesan `busy` menghentikan alur dan membacakan pesan.
- `ping` tiap 15 detik; sambung ulang bertahap (1, 2, 4, 8, 15 detik + acak); setelah 5 kegagalan berturut-turut berstatus tidak tersedia.
- Memvalidasi pesan masuk terhadap tipe `ServerMessage`; pesan tak dikenal diabaikan tanpa galat.

### 19.8 Perintah suara (`useVoiceCommand`)

- Memakai `SpeechRecognition` atau `webkitSpeechRecognition` (`lang = "id-ID"`) bila tersedia, hanya pada halaman /tunanetra, hanya untuk kata "mulai" dan "berhenti". Bila tidak tersedia, tombol tetap menjadi satu-satunya jalur dan tidak ada galat.
- Karena layanan pengenalan suara peramban dapat mengirim audio ke penyedia peramban, hal ini **dinyatakan dalam pernyataan privasi** (bagian 12.3) dan hanya aktif saat halaman kamera terbuka. Audio untuk perintah suara tidak pernah diteruskan ke server AksesKu.


### 19.9 Wireframe teks (fidelitas rendah) **[Keputusan implementasi]**

Wireframe visual dari UI/UX (Revani) belum dibuat. Sketsa teks berikut adalah **pengganti sementara** supaya tata letak dan urutan fokus jelas saat dikodekan. Bila wireframe Figma sudah ada, wireframe itu yang diikuti dan sketsa ini diperbarui; aturan bagian 19.1 dan 19.2 tetap berlaku. Semua halaman: satu kolom, lebar 360 sampai 430 px, urutan fokus dari atas ke bawah seperti digambar. `[ ]` adalah tombol atau kontrol, `( )` adalah pilihan radio, `[x]` kotak centang.

```text
/daftar                          /beranda
+------------------------------+ +------------------------------+
| h1  Daftar AksesKu           | | h1  AksesKu                  |
| [ Bacakan lagi ]             | | ServerStatus: Siap digunakan |
| Pernyataan privasi (teks)    | | [ Lanjut ke mode terakhir ]  |
| Nama  [____________]         | | [  MODE TUNANETRA          ] |
| Mode utama                   | | [  MODE TUNARUNGU          ] |
|  ( ) Tunanetra               | | [  RIWAYAT DAN PROFIL      ] |
|  ( ) Tunarungu               | +------------------------------+
| [x] Saya setuju privasi      |
| [        DAFTAR            ] |
+------------------------------+

/tunanetra                       /tunanetra/transkrip
+------------------------------+ +------------------------------+
| h1  Mode Tunanetra           | | h1  Transkrip Tunanetra      |
| [ Kembali ke Beranda ]       | | [ Kembali ke Beranda ]       |
| ServerStatus                 | | Daftar sesi (tanggal, durasi)|
| +--------------------------+ | |  > 12 Des 18.02, 3 mnt, 14   |
| |   [ MULAI / BERHENTI ]   | | | Isi sesi dipilih:            |
| |   (tinggi >= 72 px)      | | |  18.02.10 Awas, ada motor... |
| +--------------------------+ | |   Bahaya  [ Tandai salah ]   |
| Kalimat terakhir (aria-live) | |  18.02.14 Ada kursi di kanan |
| Kecepatan [-] 1,0 [+]        | |           [ Tandai salah ]   |
| Volume    [-] 1,0 [+]        | +------------------------------+
| Pratinjau kamera (aria-hidden)|
| Rilis 2: [Cari objek][Baca   |
|  teks][Ringkas][Hemat baterai]|
| Rilis 3: [ DARURAT ]         |
+------------------------------+

/tunarungu                       /tunarungu/pembicara
+------------------------------+ +------------------------------+
| h1  Mode Tunarungu           | | h1  Daftar Pembicara         |
| [ Kembali ke Beranda ]       | | [ Kembali ke Beranda ]       |
| ServerStatus                 | | Pak Bambang  12 Des  [Hapus] |
| [   MULAI / BERHENTI       ] | | Bu Neng      12 Des  [Hapus] |
| Ukuran huruf [-] 1,25 [+]    | | [ Tambah pembicara ]         |
| role=log (transkrip):        | |  Nama [___________]          |
|  (1) Pembicara 1  baru saja  | |  [x] Saya menyetujui suara   |
|      Baik, kita mulai...     | |      saya diolah menjadi     |
|  (2) Pak Bambang  3 dtk lalu | |      ciri suara. Rekaman     |
|      NAMA ANDA DISEBUT       | |      tidak disimpan.         |
| [ Ke teks terbaru ]          | |  [ Rekam sampel 10-30 dtk ]  |
| Rilis 3: [Salin] [Unduh]     | |  Penghitung waktu 00:00      |
+------------------------------+ +------------------------------+

/riwayat/suara                   /riwayat/transkrip
+------------------------------+ +------------------------------+
| h1  Riwayat Data Suara       | | h1  Riwayat Transkrip        |
| [ Kembali ke Beranda ]       | | [ Kembali ke Beranda ]       |
| Pak Bambang  didaftar 12 Des | | Filter ( )Semua ( )Tunanetra |
|              [ Hapus ]       | |        ( )Tunarungu          |
| Bu Neng      didaftar 12 Des | | 12 Des 18.02 Tunarungu 5 mnt |
|              [ Hapus ]       | |   [ Buka ]  [ Hapus ]        |
| [ HAPUS SEMUA ]              | | 11 Des 10.15 Tunanetra 3 mnt |
+------------------------------+ |   [ Buka ]  [ Hapus ]        |
                                 +------------------------------+

/profil                          /pengaturan
+------------------------------+ +------------------------------+
| h1  Profil Saya              | | h1  Pengaturan               |
| [ Kembali ke Beranda ]       | | [ Kembali ke Beranda ]       |
| Nama [____________]          | | Kecepatan suara [-] 1,0 [+]  |
| Mode utama (x)Tunanetra      | | Volume suara    [-] 1,0 [+]  |
|            ( )Tunarungu      | | [ Uji suara ]                |
| Kontak darurat (Rilis 3)     | | [x] Getaran  (keterangan bila|
| Jumlah sesi: 6  Pembicara: 2 | |     tidak didukung peramban) |
| [ SIMPAN ]                   | | Ukuran huruf [-] 1,25 [+]    |
+------------------------------+ | Rilis 3: [ Pulihkan akun ]   |
                                 |          [ Buat kode pulih ] |
                                 | [ HAPUS SELURUH DATA ]       |
                                 +------------------------------+
```

Aturan tata letak tambahan:
- Dialog **ConfirmDialog** (hapus pembicara, hapus sesi, hapus seluruh data) muncul di tengah, memuat judul, kalimat konsekuensi yang dibacakan, tombol Batal (fokus awal) dan tombol aksi.
- Pada /tunarungu pembicara 1 sampai 6 memakai warna dan nomor di 19.2; baris `user_called` diberi bingkai tebal dan teks "Nama Anda disebut".
- Pada /tunanetra pratinjau kamera boleh disembunyikan visualnya (hemat daya) selama `aria-hidden`; tombol utama tetap paling besar di layar.

---

## 20. Definition of Ready dan Definition of Done

### 20.1 Definition of Ready (Tabel 3.12 Bagian 2)

Item Product Backlog baru boleh ditarik ke Sprint Backlog bila memenuhi keempat kriteria berikut.

| No | Kriteria | Syarat terukur |
|---|---|---|
| 1 | Format User Story benar | Item fungsional (PL-, TN-, TR-) ditulis "Sebagai [pengguna], saya ingin [kebutuhan], sehingga [manfaat]"; item teknis (EN-, SP-, NFR-) memiliki tujuan teknis yang jelas |
| 2 | Acceptance Criteria terukur | Setiap item punya syarat kelulusan yang spesifik, dapat diuji, dan selaras dengan kebutuhan nonfungsional. Untuk item fungsional, bagian 6 PRD ini adalah titik awalnya |
| 3 | Story Point terisi | Estimasi disepakati lewat Planning Poker (deret Fibonacci 1, 2, 3, 5, 8, 13); item di atas 13 SP dipecah |
| 4 | Tidak ada dependensi penghambat | Item tidak tertahan item lain atau hasil spike yang belum tersedia; Sprint dan Assignee jelas |

### 20.2 Definition of Done

**DoD tim (Tabel 3.4 Bagian 1).** Sebuah item dinyatakan selesai bila:

1. Sesuai Acceptance Criteria.
2. Diuji tanpa kesalahan yang menghambat.
3. Didemokan pada Sprint Review dan disetujui Product Owner.
4. Status pada Sprint Backlog diperbarui menjadi selesai.
5. Terdokumentasi dan dapat digabungkan ke increment.

**Daftar periksa Pull Request (Bagian 3, subbab 2.3).** Dimuat otomatis dari `.github/pull_request_template.md`:

```markdown
## Daftar Periksa Definition of Done

- [ ] Kriteria penerimaan item backlog terpenuhi
- [ ] CI (lint, build, uji dasar) lulus
- [ ] Uji ditambahkan atau diperbarui untuk logika yang berubah
- [ ] Perubahan antarmuka dicek dengan TalkBack/VoiceOver
      (label, urutan fokus, aria-live, tombol >= 48 px, kontras)
- [ ] Tidak ada .env, kredensial, bobot model, atau rekaman suara
- [ ] Perubahan skema disertai berkas migrasi baru dan kebijakan RLS
- [ ] README dan .env.example diperbarui bila ada variabel baru
- [ ] Item GitHub Projects ditautkan (Closes #nomor)
```

### 20.3 Definition of Done tingkat Sprint dan Rilis **[Keputusan implementasi]**

Melengkapi DoD item (20.2) sesuai Panduan Bagian 3 subbab 5.2. Sprint selesai bila seluruh item terpilih memenuhi DoD item atau dikembalikan ke Product Backlog.

| Tingkat | Kriteria | Bukti |
|---|---|---|
| Sprint | Seluruh item terpilih memenuhi DoD item, atau item yang belum selesai dikembalikan ke Product Backlog | Papan Sprint, Pull Request ter-merge |
| Sprint | Increment dapat dijalankan di lingkungan staging atau lokal | Demo pada Sprint Review |
| Sprint | Sprint Review dan Sprint Retrospective terlaksana | Notulen |
| Sprint | Burndown dan velocity dicatat | Burndown Chart, catatan velocity |
| Rilis 1, 2, 3 | System Test lulus; target NF terkait diukur dan dilaporkan (lulus, atau deviasi dengan keputusan Product Owner) | Laporan uji, lembar pengukuran tunda |
| Rilis 1, 2, 3 | Catatan rilis dibuat dan tag rilis dipasang di GitHub | Berkas catatan rilis, tag versi |
| Rilis 1, 2, 3 | Deploy ke produksi berhasil dan `/health` menjawab `ready` (bagian 13.3) | Tangkapan layar, uji cepat dari HP lewat jaringan seluler |
| Rilis 1, 2, 3 | Tidak ada rahasia di repositori dan bundel web (NF-14) | Pemindaian teks |
| UAT | Dua putaran terlaksana (Sprint 4 dan 5) dan skenario tugas dijalankan | Lembar skenario |
| UAT | Masukan terdokumentasi, dipetakan ke ID kebutuhan, dan temuan kritis ditindaklanjuti | Daftar issue dan Product Backlog |

---

## 21. Manajemen kode dan kolaborasi

Bagian ini hanya meringkas. Rujukan lengkap dan yang berlaku adalah Bagian 3, subbab 2.3 (Manajemen Kode dan Kolaborasi Tim); bila ada perbedaan, Bagian 3 yang diikuti.

| Aspek | Aturan |
|---|---|
| Repositori | Satu repositori GitHub (monorepo): `web/`, `backend/`, `supabase/`, ditambah `.github/`, `.gitignore`, `README.md` di akar (bagian 9) |
| Cabang | `main` (dilindungi; deploy production Vercel dan sumber kode server), `develop` (integrasi), `feature/ID-nama` dan `fix/ID-nama` dari `develop`; satu cabang satu item backlog; cabang kerja dihapus setelah digabung |
| Commit | Conventional Commits: `<tipe>(<cakupan>): <deskripsi> [ID-backlog]`; tipe `feat`, `fix`, `test`, `docs`, `refactor`, `style`, `ci`, `chore`; cakupan `web`, `backend`, `supabase`, `ci`; deskripsi bahasa Indonesia, kalimat perintah, maksimal 72 karakter; perubahan yang merusak kontrak WebSocket diberi tanda `!` |
| Pull Request | Ke `develop`; judul mengikuti Conventional Commits; minimal satu peninjau selain penulis; template DoD; tautan `Closes #nomor`; squash merge |
| CI (EN-04) | GitHub Actions pada PR ke `develop` dan `main` serta push ke `develop`; `web/`: install, ESLint, `tsc`, build Next.js; `backend/`: install, lint Python, pytest `logic/` dan `/health` dengan model tiruan; tiap pekerjaan hanya berjalan bila foldernya berubah; status check wajib pada proteksi cabang |
| Rahasia | `.env*` tidak masuk repositori; `.env.example` hanya nama variabel (Lampiran B); nilai rahasia dibagikan lewat pesan pribadi; rahasia yang telanjur ter-commit harus di-rotate |
| Rilis | Setelah Sprint Review dan persetujuan Product Owner, PR `develop` ke `main`, lulus CI, diberi tag versi; deploy production Vercel dan pembaruan server di laptop |
| Pratinjau Vercel | Hanya untuk memeriksa tampilan, karena backend hanya mengizinkan domain production (bagian 13.5); pengujian dengan server AI dilakukan lokal |

Penautan ke PRD: tiap commit dan PR membawa ID backlog sehingga dapat ditelusuri ke matriks (bagian 23).

### 21.1 Alat pengembangan **[Usulan, disahkan pada Sprint Planning 1 Bagian 3]**

| Kebutuhan | Alat | Fungsi |
|---|---|---|
| Kode dan tinjauan | GitHub (monorepo, Pull Request) | Cabang, review, CODEOWNERS |
| CI | GitHub Actions | Lint, tsc, build, pytest (EN-04) |
| Scrum Board dan Burndown | GitHub Projects | Sprint Backlog, status item |
| Desain dan wireframe | Figma | Wireframe dan mockup UI/UX (bagian 19.9 menjadi pengganti sementara) |
| Uji unit | pytest (backend), Vitest (web) | Bagian 14.2 |
| Uji alur frontend ke backend | Playwright | Uji integrasi dan alur lengkap pada peramban |
| Aksesibilitas | axe, Lighthouse, TalkBack, VoiceOver | NF-07 sampai NF-09, NFR-01 |
| Komunikasi dan pertemuan | Grup percakapan tim dan Microsoft Teams | Daily Scrum asinkron, Sprint Review |

---

## 22. Catatan kesesuaian dan perbedaan dengan PRD v1.0

Dokumen ini menyelaraskan PRD v1.0 (30 November 2026) dengan Bagian 1 dan 2 yang sudah dikumpulkan dan dengan rancangan Bagian 3 yang sedang disusun. **Penomoran bab 1 sampai 17 dipertahankan** sama dengan v1.0 karena Bagian 2 dan 3 merujuknya (misalnya bab 4, 9, 10, 11, dan subbab 13.2 serta 13.5). Bab 18 sampai 25 adalah tambahan.

### 22.1 Yang tetap sama

ID dan jumlah kebutuhan (35 fungsional, 19 nonfungsional, 8 item teknis dan pengujian), prioritas, rilis, Story Point (43 item, 186 SP), tujuh tabel basis data dan aturan cascade, endpoint dan pesan WebSocket Rilis 1, tumpukan teknologi, batasan dan asumsi, target tunda, dan prinsip privasi (audio mentah tidak disimpan).

### 22.2 Perbedaan dan penyelarasan

| No | Hal | PRD v1.0 | PRD v2.0 | Alasan |
|---|---|---|---|---|
| 1 | Pembagian Sprint | Sprint 0 sampai 4 (urutan saran) | Sprint 1 sampai 5 sesuai Tabel 3.9 Bagian 2 (67, 36, 33, 14, 36 SP) | Bagian 2 sudah final |
| 2 | UAT (NFR-02) | Tidak ditempatkan | Dua putaran: Sprint 4 (validasi Rilis 1) dan Sprint 5 (penuntasan) | Tabel 3.9 menempatkan UAT di Sprint 4, Tabel 3.8 dan 3.10 di Sprint 5; keduanya dipertahankan |
| 3 | Kolom `created_at` pada `transcript_lines` | Ada | Dipertahankan; tidak tercantum di kamus data (Tabel 4.15 Bagian 2) | Dibutuhkan untuk mengurutkan dan menandai waktu ucapan; tidak mengubah tabel atau relasi. Disarankan dimasukkan saat kamus data diperbarui di Bagian 3 |
| 4 | Penambahan pada kontrak WebSocket | Pesan dasar | Penambahan opsional (`session_id`, `log_id`, `ping`/`pong`, `command`, `info`, kode galat dan notice) | Aditif; tidak mengubah pesan Rilis 1 yang sudah dipakai; ditandai pada bagian 11 |
| 5 | Format audio | Tidak ditetapkan | PCM 16-bit 16 kHz mono lewat AudioWorklet | **[Keputusan implementasi]** agar seragam antarperamban |
| 6 | Verifikasi token | "Diverifikasi" | `auth.get_user` dengan cache 60 detik | **[Keputusan implementasi]** |
| 7 | Berkas tambahan di folder | Struktur bab 9 | Ditambah berkas bertanda (+) di bagian 9, termasuk `.github/` dari Bagian 3 | Tidak mengubah struktur utama |
| 8 | Migrasi Rilis 3 | Tidak ada | `002_emergency_contact` (TN-16) dan `003_recovery_codes` (PL-07) sebagai berkas terpisah | Tabel dasar tetap tujuh |
| 9 | Parameter dan ambang | Tersebar | Dikumpulkan di bagian 18.2; nilai baru bertanda **[Usulan]** | Siap dikalibrasi lewat SP-01 dan NF-06 |
| 10 | Penulisan ID | Bagian 2 memuat salah ketik seperti `TN-010` dan beberapa baris Tabel 3.10 | Dinormalkan ke `TN-10`; daftar ID mengikuti Tabel 3.8 dan 3.9 | Mencegah salah baca |
| 11 | Halaman `/` | Cek sesi lalu arahkan | Sama; mode terakhir hanya sebagai tombol pintas di Beranda | Tidak ada pengaturan baru yang belum dirancang |
| 12 | Alat bantu tim | Tidak disebut | GitHub Actions, GitHub Projects, Vitest | Usulan tim yang disahkan pada Sprint Planning 1 (Bagian 3) |
| 13 | Anggaran tunda Mode Tunarungu | Hanya 8.5 untuk NF-01 | Ditambah 8.6 (NF-02); rujukan R-05 dan matriks 23.2 diperbarui | Rujukan R-05 menunjuk anggaran yang belum ada |
| 14 | `/health` saat memuat | 13.3 menulis `warming` | Dibetulkan menjadi `loading` | Selaras dengan 8.4 dan 11.1 |
| 15 | Risiko tambahan | 6 baris | Ditambah beban AI/Backend, Sprint 1 berat, jadwal UAT | Diminta Panduan Bagian 3 subbab 6.2 |
| 16 | User story | Tidak dimuat | Bagian 6.4, disalin dari Bagian 2 | Syarat DoR nomor 1 |
| 17 | Rincian fitur Rilis 3 dan PL-07 | Garis besar | Bagian 6.5; migrasi 003 diganti fungsi `claim_recovery` (uji PostgreSQL 16) | Rancangan lama memindahkan `profiles.id`, padahal FK ke `auth.users` |
| 18 | Endpoint pemulihan | Belum dirancang | `POST /api/recovery/create` dan `/claim`; variabel `RECOVERY_PEPPER` | Melengkapi PL-07 |
| 19 | Wireframe | Hanya aturan | Bagian 19.9 sketsa teks sementara | Wireframe Figma belum dibuat |
| 20 | DoD Sprint dan Rilis | Hanya DoD item | Bagian 20.3 | Panduan Bagian 3 subbab 5.2 |
| 21 | Alat | Playwright dan Figma tidak disebut | Bagian 21.1 dan 14.2 | Panduan Bagian 3 subbab 2.1 |
| 22 | Penguncian versi | "Versi terbaru" | Catatan di 8.3 dan `docs/VERSIONS.md` | Agar hasil pembangunan dapat diulang |
| 23 | Paket kerja per Sprint | Tersebar di 16 | Bab 25 menggabungkan semuanya di bagian paling bawah | Dipakai bersama agen pengodean |
| 24 | Dasar regulasi dan konteks UNJ | Latar belakang singkat | Bagian 1.6 | Melengkapi dasar produk dari Bagian 1 |
| 25 | Pemangku kepentingan | Persona 4 baris | Ditambah dosen pengampu dan ULD/PLD UNJ di 2.1 | Sesuai Tabel 2.3 dan teks Bagian 2 |
| 26 | Rencana validasi | Tersebar di 14.3 dan DoD | Bagian 14.5 | Tabel 2.2 Bagian 2 |
| 27 | Jadwal minggu | Hanya pointer ke Bagian 3 | Bagian 16.4 (13 minggu, 3 rilis) | Panduan Bagian 3 subbab 3.1 dan 3.2 |

### 22.3 Catatan untuk dokumen lain

- **Bagian 3, daftar variabel `web/`.** Teks Bagian 3 subbab "Pengelolaan Rahasia" menyebut `SUPABASE_SERVICE_ROLE_KEY`, `HF_TOKEN`, `MAX_SESSIONS`, dan `ALLOWED_ORIGINS` sebagai variabel `web/`, serta tidak memuat `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Menurut subbab 13.2 PRD, keempat variabel itu milik `backend/`; `web/` hanya memuat `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Perlu disesuaikan oleh pemilik Bagian 3.
- Contoh nama cabang pada Bagian 3 memuat satu penulisan yang tidak mengikuti pola `feature/ID-nama` (`feature-TR-01-...`).
- Kamus data Bagian 2 tidak memuat `created_at` pada `transcript_lines` (lihat 22.2 butir 3).

---

## 23. Matriks keterlacakan

Kolom pengujian merujuk ke bagian 14. "Supabase langsung" berarti web memanggil Supabase dengan token pengguna (dilindungi RLS) tanpa melalui backend AI.

### 23.1 Kebutuhan fungsional

| ID | Halaman | API atau WebSocket | Tabel | Pengujian |
|---|---|---|---|---|
| PL-01 | `/daftar` | Supabase Auth (`signInAnonymously`) | `profiles`, `settings` (trigger) | Daftar sekali; uji RLS |
| PL-02 | `/`, `/beranda` | Sesi Supabase | `profiles` | Daftar sekali |
| PL-03 | `/profil` | Supabase langsung | `profiles` | Integration |
| PL-04 | `/pengaturan` | Supabase langsung | `settings` dan semua tabel milik pengguna | Cek penghapusan di tabel |
| PL-05 | `/riwayat/suara` | Supabase langsung | `speakers` | Cek penghapusan di tabel |
| PL-06 | `/beranda` dan halaman mode | `GET /health`, `app_config` | `app_config` | Server mati; Integration `/health` |
| PL-07 | `/pengaturan` (Rilis 3) | `POST /api/recovery/create` dan `/claim` (6.5) | `recovery_codes` (migrasi 003) | Integration; uji pindah perangkat |
| TN-01 | `/tunanetra` | `WS /ws/tunanetra` (`frame`, `detections`) | `detection_logs` | NF-01; Unit pembuang frame |
| TN-02 | `/tunanetra` | `detections.items[].position` | | Unit `posisi` |
| TN-03 | `/tunanetra` | `detections.items[].distance` | | Unit `jarak`; kalibrasi lapangan |
| TN-04 | `/tunanetra` | `detections.items[].danger` | `detection_logs` | Unit `is_danger`, `urutkan` |
| TN-05 | `/tunanetra` | `detections.sentence`, `speak` | | Uji suara manual; Unit `susun_kalimat` |
| TN-06 | `/tunanetra` | server menyaring sebelum `detections` | | Unit `RepeatFilter` |
| TN-07 | `/tunanetra` | `notice` (`image_unclear`) | | Unit ambang; kondisi buruk |
| TN-08 | `/tunanetra` | | | axe; NFR-01; UAT |
| TN-20 | `/tunanetra/transkrip`, `/riwayat/transkrip` | Supabase langsung (baca) | `detection_logs`, `transcripts` | Integration RLS |
| TN-09 | `/tunanetra` | `start.settings.target_label` | | Unit pemetaan label |
| TN-10 | `/tunanetra` | `command` (`ocr`), `info` (`ocr`), `notice` (`no_text`) | | Uji manual dengan teks cetak |
| TN-11 | `/tunanetra` | `command` (`summary`), `info` (`summary`) | | Unit penyusun ringkasan |
| TN-12 | `/tunanetra` | | | Uji perangkat; SP-02 |
| TN-13 | `/tunanetra` | `notice` (`low_light`, `blurry`, `covered`) | | Unit heuristik kamera |
| TN-14 | `/tunanetra`, `/pengaturan` | `start.settings.fps` dan parameter klien (lebar, kualitas JPEG) | `settings` | Pemantauan fps dan data |
| TN-15 | `/tunanetra/transkrip` | Supabase langsung (`flagged_wrong`) | `detection_logs` | Integration |
| TN-16 | `/tunanetra` (Rilis 3) | | `profiles.emergency_contact` (migrasi 002) | Uji manual |
| TN-17 | `/tunanetra` (Rilis 3) | Tanpa server | | Uji offline |
| TN-18 | `/tunanetra` (Rilis 3) | `WS /ws/tunanetra` atau lokal | | Uji dengan uang kertas |
| TN-19 | `/tunanetra` (Rilis 3) | | | NF-06 per kelas lokal |
| TR-01 | `/tunarungu` | `WS /ws/tunarungu` (`audio`, `transcript`) | `transcript_lines` | NF-02, NF-04 |
| TR-02 | `/tunarungu` | `transcript.speaker` | `transcript_lines` | NF-05; Unit pelacak pembicara |
| TR-03 | `/tunarungu` | | `settings.font_scale` | axe; kontras |
| TR-07 | `/riwayat/transkrip` | Supabase langsung | `transcripts`, `transcript_lines` | Integration RLS |
| TR-04 | `/tunarungu/pembicara` | `POST /api/speakers/enroll` | `speakers` | Integration; cek `consent_at` |
| TR-05 | `/tunarungu` | `transcript.speaker` bernama | `speakers` | Uji dengan pembicara terdaftar |
| TR-06 | `/tunarungu` | `transcript.user_called` | | Unit pencocokan nama; uji perangkat |
| TR-08 | `/tunarungu`, `/riwayat/transkrip` | | | Uji manual |

### 23.2 Kebutuhan nonfungsional terhadap komponen utama

| Kebutuhan | Dipenuhi oleh | Bagian |
|---|---|---|
| NF-01, NF-02, NF-03 | Pembuang frame, model ringan, anggaran tunda, parameter fps | 8.5, 8.6, 18 |
| NF-04, NF-05, NF-06 | Spike SP-01, pengukuran WER, DER, presisi dan recall | 14 |
| NF-07, NF-08, NF-09, NF-10 | Aturan antarmuka, token desain, pengaturan suara | 19 |
| NF-11, NF-12 | Skema tanpa kolom audio, persetujuan, cascade, hapus data | 10, 12 |
| NF-13 | RLS pada semua tabel milik pengguna | 10 |
| NF-14, NF-15 | Kunci hanya di backend, HTTPS dan wss, CORS dan cek Origin | 12.4, 13.5 |
| NF-16 | Status server, sambung ulang bertahap | 11.3, 19.7 |
| NF-17 | Peramban modern, uji lintas perangkat, SP-02 | 14, 15 |
| NF-18 | `MAX_SESSIONS`, pesan `busy`, uji kapasitas | 13.4, 14 |
| NF-19 | Model dijalankan sendiri, tanpa API berbayar | 8.3 |

---

## 24. Lampiran

Seluruh isi lampiran adalah **titik awal yang siap disalin**. Kode logika (C.1 sampai C.5) sudah dijalankan pengujiannya (5 uji lulus). Kerangka backend (C.6) sudah diperiksa sintaksnya tetapi belum dijalankan terhadap model asli; lengkapi dan uji bersama SP-01. Versi pustaka tidak dikunci di sini; kunci setelah instalasi pertama berhasil (`pip freeze` dan `package-lock.json`).

### Lampiran A. Peta label COCO ke bahasa Indonesia

Berkas `backend/app/logic/label_id.py`. Keluaran YOLO selalu berlabel Inggris; nama Indonesia hanya dipakai pada kalimat dan pencarian objek (TN-09). Delapan puluh kelas COCO dipetakan seluruhnya.

```python
"""Peta label COCO (keluaran YOLO, bahasa Inggris) ke nama bahasa Indonesia untuk dibacakan."""

LABEL_ID = {
    "person": "orang", "bicycle": "sepeda", "car": "mobil", "motorcycle": "motor",
    "airplane": "pesawat", "bus": "bus", "train": "kereta", "truck": "truk", "boat": "perahu",
    "traffic light": "lampu lalu lintas", "fire hydrant": "hidran", "stop sign": "rambu berhenti",
    "parking meter": "meteran parkir", "bench": "bangku", "bird": "burung", "cat": "kucing",
    "dog": "anjing", "horse": "kuda", "sheep": "domba", "cow": "sapi", "elephant": "gajah",
    "bear": "beruang", "zebra": "zebra", "giraffe": "jerapah", "backpack": "ransel",
    "umbrella": "payung", "handbag": "tas tangan", "tie": "dasi", "suitcase": "koper",
    "frisbee": "cakram lempar", "skis": "ski", "snowboard": "papan seluncur salju",
    "sports ball": "bola", "kite": "layang-layang", "baseball bat": "pemukul bisbol",
    "baseball glove": "sarung tangan bisbol", "skateboard": "papan seluncur",
    "surfboard": "papan selancar", "tennis racket": "raket tenis", "bottle": "botol",
    "wine glass": "gelas anggur", "cup": "cangkir", "fork": "garpu", "knife": "pisau",
    "spoon": "sendok", "bowl": "mangkuk", "banana": "pisang", "apple": "apel",
    "sandwich": "roti lapis", "orange": "jeruk", "broccoli": "brokoli", "carrot": "wortel",
    "hot dog": "hot dog", "pizza": "pizza", "donut": "donat", "cake": "kue", "chair": "kursi",
    "couch": "sofa", "potted plant": "tanaman pot", "bed": "tempat tidur",
    "dining table": "meja makan", "toilet": "toilet", "tv": "televisi", "laptop": "laptop",
    "mouse": "tetikus", "remote": "remot", "keyboard": "papan ketik", "cell phone": "ponsel",
    "microwave": "microwave", "oven": "oven", "toaster": "pemanggang roti", "sink": "wastafel",
    "refrigerator": "kulkas", "book": "buku", "clock": "jam", "vase": "vas",
    "scissors": "gunting", "teddy bear": "boneka beruang", "hair drier": "pengering rambut",
    "toothbrush": "sikat gigi",
}

# Sinonim ucapan pengguna untuk pencarian objek (TN-09): kata Indonesia -> label COCO.
SINONIM = {"hp": "cell phone", "handphone": "cell phone", "telepon": "cell phone",
           "tv": "tv", "tipi": "tv", "motor": "motorcycle", "sepeda motor": "motorcycle",
           "pintu": None, "tangga": None}  # None = tidak ada di COCO; disampaikan "tidak dapat dicari"

# Kebalikan peta utama: nama Indonesia -> label COCO.
ID_KE_LABEL = {v: k for k, v in LABEL_ID.items()}
ID_KE_LABEL.update({k: v for k, v in SINONIM.items()})


def nama(label: str) -> str:
    """Nama Indonesia; label yang tidak ada dibacakan apa adanya."""
    return LABEL_ID.get(label, label)
```

### Lampiran B. Berkas konfigurasi

**B.1 `web/.env.example`**

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
```

**B.2 `backend/.env.example`**

```bash
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
HF_TOKEN=
MAX_SESSIONS=3
ALLOWED_ORIGINS=https://NAMA-PROYEK.vercel.app
# Rilis 3 (PL-07): rahasia acak panjang untuk HMAC kode pemulihan
# RECOVERY_PEPPER=

# Opsional: parameter penyetelan (nilai baku di backend/app/core/config.py)
# CONF_THRESHOLD=0.5
# NEAR_AREA_RATIO=0.20
# MID_AREA_RATIO=0.05
# ABSENT_S=3.0
# WHISPER_MODEL=base
# SPEAKER_MATCH_THRESHOLD=0.70
# SESSION_CLUSTER_THRESHOLD=0.65
```

**B.3 `backend/requirements.txt`** (rentang longgar; kunci versi setelah instalasi pertama)

```text
fastapi>=0.110
uvicorn[standard]>=0.29
pydantic>=2.6
pydantic-settings>=2.2
supabase>=2.4
ultralytics>=8.2
faster-whisper>=1.0
pyannote.audio>=3.1
torch>=2.2
numpy>=1.26
opencv-python-headless>=4.9
```

**B.4 `backend/requirements-dev.txt`** (dipakai CI; tanpa `torch` dan model)

```text
pytest>=8
httpx>=0.27
ruff>=0.4
fastapi>=0.110
pydantic>=2.6
pydantic-settings>=2.2
```

**B.5 `.gitignore`**

```gitignore
# rahasia
.env
.env.local
.env*.local

# dependensi dan hasil build
node_modules/
.next/
out/
__pycache__/
*.pyc
.venv/
venv/

# model dan data uji (tidak boleh masuk repositori)
*.pt
*.onnx
*.bin
*.safetensors
models/
*.wav
*.mp3
*.m4a
rekaman/

# sistem
.DS_Store
.vercel/
```

**B.6 `.github/workflows/ci.yml`** (EN-04; jalankan sesuai folder yang berubah)

```yaml
name: CI

on:
  pull_request:
    branches: [develop, main]
  push:
    branches: [develop]

jobs:
  changes:
    runs-on: ubuntu-latest
    outputs:
      web: ${{ steps.f.outputs.web }}
      backend: ${{ steps.f.outputs.backend }}
    steps:
      - uses: actions/checkout@v4
      - uses: dorny/paths-filter@v3
        id: f
        with:
          filters: |
            web:
              - 'web/**'
            backend:
              - 'backend/**'

  web:
    needs: changes
    if: needs.changes.outputs.web == 'true'
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: web
    env:
      NEXT_PUBLIC_SUPABASE_URL: https://example.supabase.co
      NEXT_PUBLIC_SUPABASE_ANON_KEY: dummy-key-for-build
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm
          cache-dependency-path: web/package-lock.json
      - run: npm ci
      - run: npm run lint
      - run: npx tsc --noEmit
      - run: npm test --if-present
      - run: npm run build

  backend:
    needs: changes
    if: needs.changes.outputs.backend == 'true'
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: backend
    env:
      SUPABASE_URL: https://example.supabase.co
      SUPABASE_SERVICE_ROLE_KEY: dummy
      ALLOWED_ORIGINS: https://example.vercel.app
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with:
          python-version: "3.11"
          cache: pip
          cache-dependency-path: backend/requirements-dev.txt
      - run: pip install -r requirements-dev.txt
      - run: ruff check .
      - run: pytest -q
```

Pekerjaan yang dilewati karena `if` dianggap lulus oleh status check wajib, sehingga PR yang hanya mengubah satu folder tidak tertahan. Berkas `backend/app/services/*.py` mengimpor pustaka berat (ultralytics, torch, faster-whisper, pyannote) **di dalam fungsi**, bukan di bagian atas berkas, agar `pytest` dan `/health` dapat berjalan di CI tanpa bobot model dan tanpa `HF_TOKEN`.

**B.7 `.github/CODEOWNERS`** (isi nama akun GitHub anggota; pemetaan peran mengikuti Bagian 1)

```text
# Tinjauan otomatis berdasarkan folder
/backend/                 @AKUN-MAULANA
/supabase/                @AKUN-MAULANA
/web/                     @AKUN-SITI
/web/app/globals.css      @AKUN-SITI @AKUN-REVANI
/.github/                 @AKUN-MAULANA @AKUN-NASWA
/README.md                @AKUN-KEYSHA
```

### Lampiran C. Kode referensi

Semua berkas berada di bawah `backend/app/` dan diuji oleh `backend/tests/test_logic.py`. Fungsi logika sengaja murni (tanpa model, jaringan, atau Supabase).

**C.1 `logic/posisi_jarak.py`** (TN-02, TN-03)

```python
"""Posisi (kiri/tengah/kanan) dan perkiraan jarak (dekat/sedang/jauh) dari kotak deteksi."""
from dataclasses import dataclass

# Ambang awal (usulan). Dikalibrasi ulang lewat SP-01 dan pengujian lapangan.
NEAR_AREA_RATIO = 0.20   # luas kotak / luas frame >= 0.20 -> dekat
MID_AREA_RATIO = 0.05    # luas kotak / luas frame >= 0.05 -> sedang, selain itu jauh


@dataclass(frozen=True)
class Box:
    x1: float
    y1: float
    x2: float
    y2: float


def posisi(box: Box, frame_w: int) -> str:
    """Bagi lebar frame menjadi tiga wilayah sama lebar berdasarkan titik tengah kotak."""
    cx = (box.x1 + box.x2) / 2 / frame_w
    if cx < 1 / 3:
        return "kiri"
    if cx < 2 / 3:
        return "tengah"
    return "kanan"


def jarak(box: Box, frame_w: int, frame_h: int,
          near: float = NEAR_AREA_RATIO, mid: float = MID_AREA_RATIO) -> str:
    """Perkiraan kasar dari proporsi luas kotak terhadap luas frame (bukan meter)."""
    area = max(0.0, box.x2 - box.x1) * max(0.0, box.y2 - box.y1)
    ratio = area / (frame_w * frame_h)
    if ratio >= near:
        return "dekat"
    if ratio >= mid:
        return "sedang"
    return "jauh"
```

**C.2 `logic/prioritas_bahaya.py`** (TN-04)

```python
"""Penentuan objek berbahaya dan pengurutan prioritas."""
from typing import Iterable

# Label COCO (bahasa Inggris, sesuai keluaran YOLO) yang dianggap kendaraan.
VEHICLES = {"bicycle", "car", "motorcycle", "bus", "truck", "train"}
JARAK_RANK = {"dekat": 0, "sedang": 1, "jauh": 2}


def is_danger(label: str, pos: str, dist: str) -> bool:
    """Bahaya bila: kendaraan pada jarak dekat/sedang, atau objek apa pun yang dekat di jalur depan (tengah)."""
    if label in VEHICLES and dist in ("dekat", "sedang"):
        return True
    return dist == "dekat" and pos == "tengah"


def urutkan(items: Iterable[dict]) -> list[dict]:
    """Bahaya lebih dulu, lalu yang lebih dekat, lalu keyakinan tertinggi."""
    return sorted(
        items,
        key=lambda i: (not i["danger"], JARAK_RANK[i["distance"]], -i["confidence"]),
    )
```

**C.3 `logic/filter_ulang.py`** (TN-06)

```python
"""Filter pengulangan: objek yang sama tidak dibacakan lagi sampai posisi/jaraknya berubah
atau objek tersebut hilang lalu muncul kembali."""
import time
from typing import Callable

ABSENT_S = 3.0  # objek dianggap "baru muncul" bila tidak terlihat selama >= 3 detik


class RepeatFilter:
    def __init__(self, absent_s: float = ABSENT_S, clock: Callable[[], float] = time.monotonic):
        self.absent_s = absent_s
        self.clock = clock
        # kunci (label, posisi) -> (jarak terakhir dibacakan, terakhir terlihat)
        self._state: dict[tuple[str, str], tuple[str, float]] = {}

    def apply(self, items: list[dict]) -> list[dict]:
        now = self.clock()
        out: list[dict] = []
        seen: set[tuple[str, str]] = set()
        for it in items:
            key = (it["label"], it["position"])
            seen.add(key)
            prev = self._state.get(key)
            if prev is None or prev[0] != it["distance"] or now - prev[1] >= self.absent_s:
                out.append(it)
            self._state[key] = (it["distance"], now)
        # buang entri yang sudah lama tidak terlihat
        for key in [k for k, (_, t) in self._state.items() if k not in seen and now - t >= self.absent_s]:
            del self._state[key]
        return out

    def reset(self) -> None:
        self._state.clear()
```

**C.4 `logic/kalimat_id.py`** (TN-05)

```python
"""Penyusunan kalimat bahasa Indonesia yang dibacakan."""

from .label_id import nama


def frasa(item: dict) -> str:
    return f"{nama(item['label'])} di {item['position']}, {item['distance']}"


def susun_kalimat(items: list[dict], max_items: int = 3) -> str:
    """items sudah terurut (bahaya dulu). Contoh: 'Awas, ada motor di kiri, dekat.'"""
    items = items[:max_items]
    if not items:
        return ""
    bahaya = [i for i in items if i["danger"]]
    biasa = [i for i in items if not i["danger"]]
    bagian = []
    if bahaya:
        bagian.append("Awas, ada " + "; ".join(frasa(i) for i in bahaya) + ".")
    if biasa:
        awalan = "Juga ada " if bahaya else "Ada "
        bagian.append(awalan + "; ".join(frasa(i) for i in biasa) + ".")
    return " ".join(bagian)


def pesan_gambar_kurang_jelas() -> str:
    return "Gambar kurang jelas."
```

**C.5 `tests/test_logic.py`** (jalankan dari folder `backend`: `pytest -q`; butuh `app/__init__.py` dan `app/logic/__init__.py` kosong)

```python
from app.logic.posisi_jarak import Box, posisi, jarak
from app.logic.prioritas_bahaya import is_danger, urutkan
from app.logic.filter_ulang import RepeatFilter
from app.logic.kalimat_id import susun_kalimat
from app.logic.label_id import LABEL_ID


def mk(label, pos, dist, conf, danger):
    return {"label": label, "position": pos, "distance": dist, "confidence": conf, "danger": danger}


def test_posisi():
    assert posisi(Box(0, 0, 100, 100), 640) == "kiri"
    assert posisi(Box(270, 0, 370, 100), 640) == "tengah"
    assert posisi(Box(500, 0, 600, 100), 640) == "kanan"


def test_jarak():
    assert jarak(Box(0, 0, 300, 300), 640, 480) == "dekat"
    assert jarak(Box(0, 0, 150, 150), 640, 480) == "sedang"
    assert jarak(Box(0, 0, 50, 50), 640, 480) == "jauh"


def test_bahaya_dan_urutan():
    assert is_danger("motorcycle", "kiri", "dekat")
    assert is_danger("chair", "tengah", "dekat")
    assert not is_danger("chair", "kiri", "dekat")
    assert not is_danger("car", "kiri", "jauh")
    hasil = urutkan([mk("chair", "kanan", "jauh", .9, False), mk("motorcycle", "kiri", "dekat", .87, True)])
    assert hasil[0]["label"] == "motorcycle"
    assert susun_kalimat(hasil) == "Awas, ada motor di kiri, dekat. Juga ada kursi di kanan, jauh."


def test_filter_ulang():
    t = [0.0]
    f = RepeatFilter(clock=lambda: t[0])
    a = [mk("motorcycle", "kiri", "dekat", .87, True)]
    assert len(f.apply(a)) == 1
    t[0] = 1
    assert f.apply(a) == []
    t[0] = 2
    assert f.apply([mk("motorcycle", "kiri", "sedang", .8, True)]) != []
    t[0] = 2.5
    assert f.apply([]) == []
    t[0] = 6
    assert len(f.apply([mk("motorcycle", "kiri", "sedang", .8, True)])) == 1


def test_label_lengkap():
    assert len(LABEL_ID) == 80
```

**C.6 Kerangka server** (belum dijalankan terhadap model asli)

`core/config.py`

```python
"""backend/app/core/config.py"""
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    supabase_url: str
    supabase_service_role_key: str
    hf_token: str | None = None
    max_sessions: int = 3
    allowed_origins: str = ""

    conf_threshold: float = 0.5
    near_area_ratio: float = 0.20
    mid_area_ratio: float = 0.05
    absent_s: float = 3.0
    max_items: int = 3
    unclear_cooldown_s: float = 10.0
    whisper_model: str = "base"
    speaker_match_threshold: float = 0.70
    session_cluster_threshold: float = 0.65

    @property
    def allowed_origins_list(self) -> list[str]:
        return [o.strip() for o in self.allowed_origins.split(",") if o.strip()]


settings = Settings()
```

`core/session_limit.py`

```python
"""backend/app/core/session_limit.py (EN-03)"""
import asyncio

from app.core.config import settings


class SessionLimiter:
    def __init__(self, max_sessions: int) -> None:
        self.max_sessions = max_sessions
        self.active = 0
        self._lock = asyncio.Lock()

    async def acquire(self) -> bool:
        async with self._lock:
            if self.active >= self.max_sessions:
                return False
            self.active += 1
            return True

    async def release(self) -> None:
        async with self._lock:
            self.active = max(0, self.active - 1)


limiter = SessionLimiter(settings.max_sessions)
```

`api/health.py`

```python
"""backend/app/api/health.py"""
from fastapi import APIRouter

from app.core.session_limit import limiter
from app.services import yolo_detector

router = APIRouter()


@router.get("/health")
async def health() -> dict:
    ready = yolo_detector.is_ready()  # tambahkan pemeriksaan Whisper dan pyannote bila Mode Tunarungu aktif
    return {
        "status": "ready" if ready else "loading",
        "active_sessions": limiter.active,
        "max_sessions": limiter.max_sessions,
    }
```

`services/yolo_detector.py`. Model dipanggil dengan ambang rendah (0,25) agar logika "mayoritas meragukan" (TN-07) dapat menghitung deteksi di bawah 0,5; penyaringan 0,5 dilakukan di `ws/tunanetra.py`.

```python
"""backend/app/services/yolo_detector.py -- import berat dilakukan malas (lazy) agar CI tanpa model tetap jalan."""
_model = None


def load() -> None:
    global _model
    from ultralytics import YOLO  # import di sini, bukan di atas berkas
    _model = YOLO("yolov8n.pt")  # varian ringan; bobot diunduh otomatis saat pertama dipakai


def is_ready() -> bool:
    return _model is not None


def detect(jpeg_bytes: bytes) -> list[dict]:
    """Mengembalikan [{label, confidence, box: (x1, y1, x2, y2)}]; label berbahasa Inggris (nama kelas COCO)."""
    import cv2
    import numpy as np

    img = cv2.imdecode(np.frombuffer(jpeg_bytes, np.uint8), cv2.IMREAD_COLOR)
    if img is None:
        return []
    result = _model.predict(img, conf=0.25, verbose=False)[0]  # ambang rendah; penyaringan 0,5 dilakukan di logika
    names = result.names
    return [
        {"label": names[int(b.cls)], "confidence": float(b.conf), "box": tuple(float(v) for v in b.xyxy[0])}
        for b in result.boxes
    ]
```

`main.py`

```python
"""backend/app/main.py"""
import asyncio
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import health
from app.core.config import settings
from app.services import yolo_detector


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Model dimuat sekali di thread terpisah; /health menjawab "loading" sampai selesai.
    asyncio.create_task(asyncio.to_thread(yolo_detector.load))
    # Muat Whisper dan pyannote dengan cara yang sama (services/whisper_stt.py, diarization.py).
    yield


app = FastAPI(title="AksesKu AI", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins_list,  # hanya domain production Vercel
    allow_methods=["GET", "POST"],
    allow_headers=["Authorization", "Content-Type"],
)

app.include_router(health.router)
# from app.ws import tunanetra, tunarungu
# app.include_router(tunanetra.router)
# app.include_router(tunarungu.router)
```

`ws/tunanetra.py`. Kerangka alur Mode Tunanetra mengikuti bagian 11.3 dan 18.1. Fungsi `core/auth.verify_token` (bagian 12.1) dan `core/supabase_client.db` (`create_transcript`, `add_detection_log`, `end_transcript`) belum disertakan di sini; implementasinya mengikuti skema bagian 10. `ws/tunarungu.py` mengikuti pola yang sama dengan pipeline bagian 18.6.

```python
"""backend/app/ws/tunanetra.py (kerangka). Alur: origin -> auth -> batas sesi -> start -> frame."""
import asyncio
import base64
import json
import logging
import time

from fastapi import APIRouter, WebSocket, WebSocketDisconnect

from app.core.auth import AuthError, verify_token
from app.core.config import settings
from app.core.session_limit import limiter
from app.core.supabase_client import db
from app.logic.filter_ulang import RepeatFilter
from app.logic.kalimat_id import pesan_gambar_kurang_jelas, susun_kalimat
from app.logic.posisi_jarak import Box, jarak, posisi
from app.logic.prioritas_bahaya import is_danger, urutkan
from app.services import yolo_detector

log = logging.getLogger("aksesku.ws.tunanetra")
router = APIRouter()

MAX_FRAME_BYTES = 512 * 1024


async def kirim(ws: WebSocket, **pesan) -> None:
    await ws.send_text(json.dumps(pesan, ensure_ascii=False))


@router.websocket("/ws/tunanetra")
async def ws_tunanetra(ws: WebSocket) -> None:
    # 1. Origin (browser tidak menerapkan CORS pada WebSocket)
    if ws.headers.get("origin") not in settings.allowed_origins_list:
        await ws.accept()
        await ws.close(code=4403)
        return
    await ws.accept()

    # 2. Autentikasi: pesan pertama harus auth dalam 10 detik
    try:
        raw = await asyncio.wait_for(ws.receive_text(), timeout=10)
        msg = json.loads(raw)
        if msg.get("type") != "auth":
            raise AuthError("pesan pertama bukan auth")
        user_id = await verify_token(msg["token"])
    except asyncio.TimeoutError:
        await ws.close(code=4408)
        return
    except (AuthError, KeyError, json.JSONDecodeError):
        await kirim(ws, type="error", code="auth_failed",
                    message="Sesi tidak valid, silakan daftar ulang.")
        await ws.close(code=4401)
        return

    if not yolo_detector.is_ready():
        await kirim(ws, type="error", code="model_loading", message="Server sedang menyiapkan model.")
        await ws.close(code=1013)
        return

    # 3. Batas sesi aktif (EN-03)
    if not await limiter.acquire():
        await kirim(ws, type="busy", message="Server sedang penuh, coba lagi sebentar.")
        await ws.close(code=1013)
        return

    session_id = None
    try:
        # 4. Tunggu start
        msg = json.loads(await ws.receive_text())
        if msg.get("type") != "start" or msg.get("mode") != "tunanetra":
            await kirim(ws, type="error", code="bad_state", message="Mulai dengan pesan start.")
            return
        cfg = msg.get("settings", {})
        conf = float(cfg.get("confidence_threshold", settings.conf_threshold))
        target = cfg.get("target_label")  # TN-09 (Rilis 2)
        session_id = await db.create_transcript(user_id, mode="tunanetra")
        await kirim(ws, type="ready", session_id=session_id)

        filtr = RepeatFilter(absent_s=settings.absent_s)
        latest: dict | None = None  # hanya frame terbaru yang diproses (NF-03)
        last_unclear = -1e9

        while True:
            msg = json.loads(await ws.receive_text())
            tipe = msg.get("type")
            if tipe == "stop":
                break
            if tipe == "ping":
                await kirim(ws, type="pong")
                continue
            if tipe != "frame":
                await kirim(ws, type="error", code="bad_message", message="Pesan tidak dikenal.")
                continue
            if len(msg.get("data", "")) * 3 // 4 > MAX_FRAME_BYTES:
                await kirim(ws, type="error", code="payload_too_large", message="Gambar terlalu besar.")
                continue

            latest = msg  # frame lama otomatis tergantikan
            jpeg = base64.b64decode(latest["data"])
            w, h = int(latest["w"]), int(latest["h"])

            # deteksi berjalan di thread terpisah agar loop tidak terblokir
            semua = await asyncio.to_thread(yolo_detector.detect, jpeg)  # [{label, confidence, box}]
            dets = [d for d in semua if d["confidence"] >= conf]  # TN-07: di bawah ambang tidak dibacakan

            # TN-07: minimal dua deteksi dan mayoritasnya meragukan -> "Gambar kurang jelas" (maks sekali per 10 detik)
            ragu = len(semua) - len(dets)
            sekarang = time.monotonic()
            if (len(semua) >= 2 and ragu > len(semua) / 2
                    and sekarang - last_unclear >= settings.unclear_cooldown_s):
                last_unclear = sekarang
                await kirim(ws, type="notice", code="image_unclear", message=pesan_gambar_kurang_jelas())

            if not dets:
                continue  # tidak ada yang perlu dibacakan
            items = []
            for d in dets:
                x1, y1, x2, y2 = d["box"]
                b = Box(x1, y1, x2, y2)
                pos, dist = posisi(b, w), jarak(b, w, h)
                items.append({"label": d["label"], "confidence": d["confidence"],
                              "position": pos, "distance": dist,
                              "danger": is_danger(d["label"], pos, dist)})
            if target:  # TN-09: hanya objek target dan bahaya
                items = [i for i in items if i["label"] == target or i["danger"]]
            items = filtr.apply(urutkan(items))
            if not items:
                continue

            kalimat = susun_kalimat(items, settings.max_items)
            speak = True
            await kirim(ws, type="detections", seq=latest["seq"],
                        items=items, sentence=kalimat, speak=speak)
            await db.add_detection_log(session_id, user_id, kalimat, items,
                                       has_danger=any(i["danger"] for i in items))
    except WebSocketDisconnect:
        pass
    except Exception:  # jangan membocorkan detail ke klien
        log.exception("galat sesi tunanetra")
        try:
            await kirim(ws, type="error", code="internal", message="Terjadi gangguan pada server.")
        except Exception:
            pass
    finally:
        await limiter.release()
        if session_id:
            await db.end_transcript(session_id)
```

### Lampiran D. Langkah memulai dari nol

Urutan perintah untuk membuat kerangka proyek sesuai bagian 9. Jalankan dari folder kosong `aksesku/`.

```bash
# 1. Repositori
git init -b main
git switch -c develop

# 2. Web (Next.js, App Router, TypeScript)
npx create-next-app@latest web --ts --app --eslint --use-npm --import-alias "@/*"
cd web
npm install @supabase/supabase-js
npm install -D vitest
cd ..

# 3. Supabase (CLI)
npx supabase init            # membuat supabase/config.toml
# salin SQL bagian 10 ke supabase/migrations/001_init.sql dan supabase/seed.sql
# tautkan project lalu dorong skema:
npx supabase link --project-ref <ref-project>
npx supabase db push

# 4. Backend
mkdir -p backend/app/{api,ws,services,logic,core} backend/tests
touch backend/app/__init__.py backend/app/{api,ws,services,logic,core}/__init__.py
cd backend
python3.11 -m venv .venv
source .venv/bin/activate           # Windows: .venv\Scripts\activate
pip install -r requirements-dev.txt # cukup untuk menjalankan uji logika
pip install -r requirements.txt     # saat siap memuat model (unduhan besar)
cp .env.example .env                # isi nilai asli
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

**`web/lib/supabase.ts`**

```ts
import { createClient } from "@supabase/supabase-js";

export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  { auth: { persistSession: true, autoRefreshToken: true } }
);

export async function ensureSession() {
  const { data } = await supabase.auth.getSession();
  if (data.session) return data.session;
  const { data: created, error } = await supabase.auth.signInAnonymously();
  if (error) throw error;
  return created.session!;
}
```

**`web/lib/config.ts`** (alamat server AI dibaca dari `app_config`; tidak ditulis di kode)

```ts
import { supabase } from "./supabase";

export interface AiConfig { httpUrl: string; wsUrl: string }

export async function loadAiConfig(): Promise<AiConfig> {
  const { data, error } = await supabase
    .from("app_config")
    .select("key, value")
    .in("key", ["ai_http_url", "ai_ws_url"]);
  if (error || !data) throw new Error("Konfigurasi server tidak dapat dibaca");
  const map = Object.fromEntries(data.map((r) => [r.key, r.value]));
  return { httpUrl: map["ai_http_url"], wsUrl: map["ai_ws_url"] };
}
```

Urutan pengerjaan setelah kerangka berdiri mengikuti bagian 16.3.

### Lampiran E. Glosarium

| Istilah | Arti |
|---|---|
| AC / KP | Acceptance Criteria / Kriteria Penerimaan: syarat kelulusan sebuah item |
| Anonymous Sign-In | Akun Supabase tanpa email atau kata sandi, dikenali lewat sesi di peramban |
| `aria-live` | Atribut agar pembaca layar mengumumkan perubahan isi halaman |
| Backlog / Sprint Backlog | Daftar pekerjaan produk / pekerjaan yang diambil untuk satu Sprint |
| Cascade | Penghapusan baris turunan otomatis ketika baris induk dihapus |
| DER | Diarization Error Rate, ukuran kesalahan pemisahan pembicara |
| DoD / DoR | Definition of Done / Definition of Ready |
| Embedding / voiceprint | Deretan angka ciri suara seseorang; bukan rekaman |
| Enabler | Item teknis pendukung (EN-) yang tidak langsung terlihat pengguna |
| fps | Frame per detik yang dikirim kamera |
| JWT | Token tanda masuk yang dikeluarkan Supabase |
| NF / FR | Nonfungsional / Fungsional |
| PCM16 | Audio mentah 16-bit tanpa kompresi |
| RLS | Row Level Security: aturan akses per baris pada Postgres |
| Spike | Penelitian singkat berbatas waktu untuk mengurangi ketidakpastian (SP-) |
| SUS | System Usability Scale, kuesioner usability |
| Tunnel | Jalur dari internet ke laptop tanpa membuka port (Cloudflare Tunnel) |
| UAT | User Acceptance Testing bersama pengguna sasaran |
| WER | Word Error Rate, ukuran kesalahan transkripsi |
| YOLO | Model deteksi objek real-time (YOLOv8 varian ringan) |

---

*Akhir dokumen PRD AksesKu v2.0.*

---

## 25. Paket kerja per Sprint untuk agen pengodean

Bab ini **menggabungkan semua yang berkaitan dengan Sprint** dalam satu tempat: rilis, isi dan SP tiap Sprint, berkas yang dibuat, migrasi, langkah yang harus dikerjakan manusia, dan cara memeriksa selesai. Isinya tidak mengubah item, Sprint, atau SP di bagian 3 dan 16; bila ada perbedaan, bagian 3 dan 16 yang benar. Bab ini ditaruh paling bawah agar penomoran bab 1 sampai 17 tetap sama dengan Bagian 2 dan 3.

### 25.1 Cara memakai bersama AI agent

1. Taruh berkas `CLAUDE.md` (25.2) di akar repositori. Berikan PRD ini sebagai `docs/PRD.md`.
2. Kerjakan **satu Sprint per sesi**. Awali dengan: "Baca CLAUDE.md dan docs/PRD.md. Kerjakan Sprint N sesuai 25.3. Kerjakan item berurutan, jalankan uji tiap item, dan berhenti di titik yang butuh tindakan manusia."
3. Setelah tiap item: jalankan uji (pytest, Vitest, lint, `tsc`, build), periksa kriteria penerimaan di bagian 6, lalu pindah ke item berikut. Satu cabang dan satu Pull Request per item (bagian 21).
4. Tindakan yang **tidak bisa** dilakukan agen dan harus dikerjakan manusia ditandai **[Manusia]** di 25.3.
5. Jangan memulai Sprint berikut sebelum DoD Sprint (20.3) terpenuhi.

### 25.2 Isi `CLAUDE.md` yang disarankan

```markdown
# AksesKu (aturan untuk agen)
- Sumber kebenaran: docs/PRD.md. Jangan ubah ID, prioritas, SP, tujuh tabel, atau kontrak WebSocket Rilis 1.
- Monorepo: web/ (Next.js App Router, TypeScript), backend/ (Python 3.11, FastAPI), supabase/ (migrasi SQL).
- Semua teks antarmuka bahasa Indonesia; <html lang="id">.
- Aksesibilitas wajib (PRD 19.1): WCAG 2.2 AA, target sentuh >= 48 px (tombol utama >= 72 px), kontras >= 4,5:1,
  satu h1 per halaman, aria-live untuk hasil dinamis, warna bukan satu-satunya penanda.
- Privasi: audio mentah dan gambar kamera TIDAK PERNAH disimpan. Tidak ada kolom atau tabel audio.
- Kunci: SUPABASE_SERVICE_ROLE_KEY hanya di backend/.env. Jangan commit .env, bobot model, atau rekaman.
- logic/ di backend hanya fungsi murni (tanpa model, jaringan, Supabase). Parameter dari core/config.py.
- Satu cabang satu item: feature/ID-nama (contoh feature/TN-06-filter-ulang). Commit: Conventional Commits memuat ID.
- Sebelum menyatakan item selesai: kriteria penerimaan PRD bagian 6 terpenuhi, uji lulus, daftar periksa PR (PRD 20.2) terisi.
- Catat versi pustaka sebenarnya di docs/VERSIONS.md (PRD 8.3). Jangan upgrade versi besar tanpa izin.
- Bila PRD ambigu atau bertentangan, berhenti dan tanyakan; jangan menebak.
```

### 25.3 Per Sprint

#### Sprint 1 (67 SP, Rilis 1): fondasi dan alur inti

- **Item:** EN-01 (2), EN-02 (5), EN-03 (3), EN-04 (3), SP-01 (8), PL-01 (3), PL-02 (2), PL-03 (3), PL-04 (3), PL-06 (3), TN-01 (8), TN-02 (3), TN-03 (5), TN-05 (3), TR-01 (13).
- **Urutan:** bagian 16.3 baris Sprint 1.
- **Berkas:** `.github/` (ci.yml, pull_request_template.md, CODEOWNERS), `README.md`, `.gitignore`; `supabase/` (001_init.sql, seed.sql, config.toml); `backend/app/` (main, api/health, ws/tunanetra, ws/tunarungu, services/yolo_detector, services/whisper_stt, logic/posisi_jarak, logic/kalimat_id, logic/label_id, core/config, auth, session_limit, supabase_client, schemas) dan `backend/tests/`; `web/` (halaman /, /daftar, /beranda, /tunanetra, /tunarungu versi sederhana, /profil, /pengaturan; komponen BigButton, CameraView, ServerStatus, PageShell, ConfirmDialog, TranscriptLine, SpeakerLabel; hook useCamera, useMicrophone, useAiSocket, useWarmup, useSpeech, useRequireSession; lib supabase, config, tts, protocol, palette; `public/worklets/pcm-processor.js`).
- **[Manusia]:** buat project Supabase, aktifkan Anonymous Sign-Ins, jalankan migrasi; buat akun Hugging Face dan setujui syarat model pyannote untuk `HF_TOKEN`; pasang `cloudflared`; hubungkan repositori ke Vercel (Root Directory `web`); isi `app_config`; proteksi cabang `main`; jalankan SP-01 di laptop server dan catat hasilnya.
- **Selesai bila:** deploy kerangka berjalan di tiga tempat (13.1); pengguna dapat daftar, tutup peramban, buka lagi langsung ke Beranda; status server tampil dan dibacakan; kamera menghasilkan kalimat deteksi berbunyi; Mode Tunarungu menampilkan teks sederhana; CI hijau; catatan SP-01 (tunda, WER awal, rekomendasi model) tersimpan di `docs/sp01-benchmark.md`.

#### Sprint 2 (36 SP, Rilis 1): aman, tidak berulang, aksesibel, berlabel pembicara

- **Item:** TN-04 (3), TN-06 (5), TN-07 (3), TN-08 (5), TN-20 (3), TR-02 (8), TR-03 (3), TR-07 (3), SP-02 (3).
- **Berkas:** `logic/prioritas_bahaya`, `logic/filter_ulang`; `services/diarization`; halaman `/tunanetra/transkrip`, `/riwayat/transkrip`; hook `useVoiceCommand`; penyempurnaan `/tunarungu` (label, warna, auto-scroll); `docs/sp02-getaran-ios.md`.
- **[Manusia]:** uji getaran di iPhone dan Android untuk SP-02 dan catat hasilnya; uji awal dengan TalkBack dan VoiceOver.
- **Selesai bila:** bahaya didahulukan dengan "Awas" dan memotong antrean; objek sama tidak diulang; di bawah 50% tidak dibacakan; transkrip tunanetra dapat dibuka per sesi; transkrip tunarungu berlabel "Pembicara n" dan tersimpan; **Rilis 1 siap UAT putaran 1**.

#### Sprint 3 (33 SP, Rilis 2): fitur lanjutan tahap pertama

- **Item:** PL-05 (3), TN-09 (5), TN-10 (5), TN-11 (5), TN-12 (5), TR-04 (5), TR-05 (5).
- **Berkas:** halaman `/riwayat/suara`, `/tunarungu/pembicara`; `api/speakers.py` (`POST /api/speakers/enroll`, bagian 11.4); `services/voiceprint`, `services/ocr`; hook `useVibrate`; pesan `command` dan `info` (bagian 11.2); tombol Cari objek, Baca teks, Ringkas sekitar.
- **[Manusia]:** putuskan Tesseract atau EasyOCR berdasarkan kecepatan (8.3); rekam sampel suara uji dengan persetujuan; hubungi ULD/PLD UNJ untuk jadwal UAT (risiko di 15.2).
- **Selesai bila:** pembicara terdaftar dengan persetujuan, namanya tampil di transkrip; hapus pembicara menghapus voiceprint; pencarian objek, OCR, dan ringkasan berfungsi; getaran bahaya aktif atau ada pengganti (SP-02).

#### Sprint 4 (14 SP, Rilis 2 dan UAT putaran 1): penyangga, kualitas, dan uji pengguna

- **Item:** TN-13 (3), TN-14 (3), TN-15 (2), TR-06 (3), NFR-01 (3), NFR-02 putaran 1 (SP dihitung di Sprint 5).
- **Berkas:** `services/camera_quality` (parameter 18.5); mode hemat baterai di `useCamera`; tombol Tandai salah (`flagged_wrong`); getaran dan sorotan `user_called` di /tunarungu.
- **[Manusia]:** uji screen reader menyeluruh (NFR-01); jalankan UAT putaran 1 bersama pengguna sasaran lewat ULD/PLD UNJ; Product Owner menerima atau menolak; perbaiki temuan memakai sisa kapasitas Sprint ini.
- **Selesai bila:** semua alur inti lolos TalkBack dan VoiceOver; NF-01 dan NF-02 diukur dan dilaporkan; kriteria Rilis 1 dan 2 (14.4) terpenuhi; temuan UAT masuk backlog.

#### Sprint 5 (36 SP, Rilis 3 dan UAT putaran 2): fitur opsional

- **Item:** PL-07 (5), TN-16 (3), TN-17 (8), TN-18 (5), TN-19 (8), TR-08 (2), NFR-02 (5, putaran 2).
- **Berkas dan rincian:** bagian 6.5; migrasi `002_emergency_contact.sql` dan `003_recovery_codes.sql` (10.4); `api/recovery.py`; `web/lib/logic/` (port TypeScript), `web/public/models/`.
- **[Manusia]:** kumpulkan dan label dataset uang kertas (TN-18) dan objek lokal (TN-19); lisensi dataset diperiksa Product Owner; UAT putaran 2; stabilisasi dan deploy final.
- **Selesai bila:** item Opsional yang dikerjakan memenuhi kriteria penerimaan (yang tidak sempat dipotong lebih dulu, 14.4); UAT putaran 2 selesai dan catatan masukan ditutup; DoD Rilis 3 (20.3) terpenuhi.

### 25.4 Rilis dan Sprint dalam satu tabel

| Sprint | SP | Item | Rilis | Titik uji pengguna |
|---|---|---|---|---|
| 1 | 67 | 15 | Rilis 1 (bagian awal) | tidak ada |
| 2 | 36 | 9 | Rilis 1 | siap UAT putaran 1 |
| 3 | 33 | 7 | Rilis 2 (bagian awal) | koordinasi jadwal UAT |
| 4 | 14 | 5 | Rilis 2 | UAT putaran 1 (validasi Rilis 1) |
| 5 | 36 | 7 | Rilis 3 | UAT putaran 2 |
| **Total** | **186** | **43** | 3 rilis | |
