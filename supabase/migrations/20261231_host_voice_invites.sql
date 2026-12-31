-- 1. Add optional personalized host voice invitation columns to public.guests
alter table public.guests
  add column if not exists voice_path text,
  add column if not exists voice_duration_sec integer not null default 0,
  add column if not exists voice_waveform smallint[] not null default '{}';

-- 2. Single-row settings table for an optional default voice invitation (for guests without a custom clip)
create table if not exists public.invitation_settings (
  id text primary key default 'default',
  default_voice_path text,
  default_voice_duration_sec integer not null default 0,
  default_voice_waveform smallint[] not null default '{}',
  updated_at timestamptz not null default now()
);

alter table public.invitation_settings enable row level security;

grant select on public.invitation_settings to anon, authenticated;
grant insert, update, delete on public.invitation_settings to authenticated;

drop policy if exists "invitation_settings_select_public" on public.invitation_settings;
create policy "invitation_settings_select_public"
  on public.invitation_settings for select
  to anon, authenticated
  using (true);

drop policy if exists "invitation_settings_write_admin" on public.invitation_settings;
create policy "invitation_settings_write_admin"
  on public.invitation_settings for insert
  to authenticated
  with check ((select auth.uid()) is not null);

drop policy if exists "invitation_settings_update_admin" on public.invitation_settings;
create policy "invitation_settings_update_admin"
  on public.invitation_settings for update
  to authenticated
  using ((select auth.uid()) is not null)
  with check ((select auth.uid()) is not null);

drop policy if exists "invitation_settings_delete_admin" on public.invitation_settings;
create policy "invitation_settings_delete_admin"
  on public.invitation_settings for delete
  to authenticated
  using ((select auth.uid()) is not null);
