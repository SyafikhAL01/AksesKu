# Daftar Versi Pustaka Terpasang (EN-01)

Dicatat sesuai aturan PRD 8.3 dari keluaran `npm ls --depth=0` dan `pip freeze` pada instalasi pertama.

## Frontend (`web/`)
- `next`: `16.5.1`
- `react`: `19.3.1`
- `react-dom`: `19.3.1`
- `@supabase/supabase-js`: `2.120.0`
- `tailwindcss`: `4.3.3`
- `@tailwindcss/turbopack`: `4.3.3`
- `typescript`: `5.9.3`
- `eslint`: `10.17.0`
- `eslint-config-next`: `16.5.1`
- `vitest`: `3.2.7`

## Backend (`backend/` — dependensi dev & API inti)
- `fastapi`: `0.168.0`
- `starlette`: `1.10.0`
- `pydantic`: `2.14.4`
- `pydantic_core`: `2.50.5`
- `pydantic-settings`: `2.16.4`
- `httpx`: `0.29.0`
- `pytest`: `9.2.0`
- `ruff`: `0.17.7`
- `anyio`: `4.16.0`
- `python-dotenv`: `1.2.4`

> **Catatan:** Dependensi berat model AI pada `backend/requirements.txt` (`supabase`, `ultralytics`, `faster-whisper`, `pyannote.audio`, `torch`, `numpy`, `opencv-python-headless`) dan `cloudflared` belum diinstal di lingkungan ini; kunci versinya di sini setelah instalasi di laptop server saat langkah `[Manusia]` (`SP-01`).
