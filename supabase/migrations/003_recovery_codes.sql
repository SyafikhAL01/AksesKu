-- 003_recovery_codes.sql (PL-07, Sprint 5)
create table if not exists public.recovery_codes (
  user_id     uuid primary key references public.profiles (id) on delete cascade,
  code_hash   text        not null,        -- HMAC kode; kode asli hanya ditampilkan sekali
  created_at  timestamptz not null default now()
);
alter table public.recovery_codes enable row level security;
-- Tidak ada kebijakan untuk klien: pembuatan dan klaim kode hanya lewat backend (service role).
revoke all on public.recovery_codes from anon, authenticated;

-- Memindahkan seluruh data akun lama ke akun anonim baru dalam satu transaksi.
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

  delete from settings where user_id = p_new;
  update settings    set user_id  = p_new where user_id  = p_old;
  update speakers    set owner_id = p_new where owner_id = p_old;
  update transcripts set user_id  = p_new where user_id  = p_old;
  delete from recovery_codes where user_id = p_old;
  delete from profiles where id = p_old;
end;
$$;
revoke all on function public.claim_recovery(uuid, uuid) from public, anon, authenticated;
grant execute on function public.claim_recovery(uuid, uuid) to service_role;
