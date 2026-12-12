-- 002_emergency_contact.sql (TN-16, Sprint 5)
alter table public.profiles add column if not exists emergency_contact text;
