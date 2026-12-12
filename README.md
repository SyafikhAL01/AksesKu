# AksesKu

Platform aksesibilitas web untuk mahasiswa tunanetra dan tunarungu.

## Struktur Monorepo

- `web/` — Frontend Next.js (App Router, TypeScript, Tailwind CSS) untuk Vercel
- `backend/` — Backend Python 3.11 FastAPI + WebSocket (YOLOv8, `faster-whisper`, `pyannote.audio`)
- `supabase/` — Migrasi SQL, seed awal `app_config`, dan konfigurasi Supabase
- `docs/` — PRD (`docs/PRD.md`), ringkasan scan (`docs/ringkasan-scan.md`), daftar versi (`docs/VERSIONS.md`), dan catatan benchmark (`docs/sp01-benchmark.md`)

## Menjalankan Secara Lokal

### 1. Supabase
1. Buat project Supabase baru dan aktifkan **Anonymous Sign-Ins** pada **Authentication > Providers**.
2. Jalankan `supabase/migrations/001_init.sql` lalu `supabase/seed.sql` via `supabase db push` atau SQL Editor.

### 2. Backend (Python 3.11)
```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate
# Linux/macOS: source .venv/bin/activate
pip install -r requirements-dev.txt   # untuk uji logika & CI tanpa model
pip install -r requirements.txt       # untuk menjalankan server AI penuh
cp .env.example .env                  # isi SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, HF_TOKEN, ALLOWED_ORIGINS
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

### 3. Cloudflare Tunnel
```bash
cloudflared tunnel --url http://localhost:8000
```
Salin URL `https://...trycloudflare.com` ke tabel `app_config` (`ai_http_url` dan `ai_ws_url` berawalan `wss://`).

### 4. Frontend (`web/`)
```bash
cd web
npm install
cp .env.example .env.local            # isi NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY
npm run dev
```

## Pengujian
- Backend (unit & integrasi ringan): `cd backend && pytest -q && ruff check .`
- Frontend: `cd web && npm run lint && npx tsc --noEmit && npm test && npm run build`
