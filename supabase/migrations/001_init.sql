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
