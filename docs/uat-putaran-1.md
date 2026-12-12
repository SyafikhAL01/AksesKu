# Daftar Periksa Uji Aksesibilitas (NFR-01) & UAT Putaran 1 (NFR-02)

Status: **Menunggu pelaksanaan oleh `[Manusia]` bersama ULD/PLD UNJ**

## 1. Uji Pembaca Layar — NFR-01 (TalkBack & VoiceOver)
- [ ] `/daftar`: pernyataan privasi terbaca, kolom nama/mode/checkbox berlabel jelas, galat dibacakan.
- [ ] `/beranda`: satu `<h1>`, status server (`aria-live`) terbaca, tombol pintas & 3 tombol utama >= 72 px.
- [ ] `/tunanetra`: tombol Mulai/Berhenti >= 72 px, kalimat deteksi & peringatan bahaya terbaca, pratinjau kamera `aria-hidden`, perintah suara berfungsi sebagai tambahan.
- [ ] `/tunarungu`: area transkrip (`role="log"`, `aria-live`) terbaca, label pembicara berisi ikon + teks + warna, tombol `Ke teks terbaru` bekerja.
- [ ] `/tunanetra/transkrip`, `/riwayat/transkrip`, `/riwayat/suara`, `/tunarungu/pembicara`, `/profil`, `/pengaturan`: semua tombol >= 48 px, dialog konfirmasi memindahkan fokus ke Batal dan kembali ke pemicu saat ditutup.

## 2. Pengukuran Target Nonfungsional (Rilis 1 & 2)
- [ ] `NF-01`: Tunda rata-rata Mode Tunanetra < 1 detik (30 percobaan).
- [ ] `NF-02`: Tunda rata-rata Mode Tunarungu < 5 detik (20 percobaan).
- [ ] `NF-04`: WER transkripsi bahasa Indonesia pada rekaman nyata dilaporkan.
- [ ] `NF-05`: DER pemisahan pembicara (2–3 pembicara) dilaporkan.
- [ ] `NF-06`: Presisi & recall deteksi objek per kelas dilaporkan.
- [ ] `NF-10`: Kejelasan suara di tempat ramai diuji bersama peserta UAT.
- [ ] `NF-13` & `NF-14`: Uji RLS 2 akun & pemindaian tidak ada kunci rahasia di repo/bundel web.

## 3. Catatan Masukan UAT Putaran 1
| ID Temuan | Kebutuhan Terkait | Deskripsi | Keputusan PO |
|---|---|---|---|
| _belum diisi_ | | | |
