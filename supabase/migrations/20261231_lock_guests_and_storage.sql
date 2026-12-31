-- 1. Lock direct SELECT on public.guests to authenticated Admin only
--    (prevents anonymous users from running SELECT * or searching by name via REST API)
drop policy if exists "guests_select_public" on public.guests;
revoke select on public.guests from anon;

drop policy if exists "guests_select_admin" on public.guests;
create policy "guests_select_admin"
  on public.guests for select
  to authenticated
  using ((select auth.uid()) is not null);

-- 2. Exact-ID-only RPC for anonymous guest lookup (/invite/<uuid>)
--    Returns at most 1 row matching the exact UUID; cannot search by name or list all guests.
create or replace function public.get_guest_by_id(p_guest_id text)
returns table (
  id text,
  name text,
  voice_path text,
  voice_duration_sec integer,
  voice_waveform smallint[]
)
language sql
security definer
set search_path = public
as $$
  select g.id, g.name, g.voice_path, g.voice_duration_sec, g.voice_waveform
  from public.guests g
  where g.id = trim(coalesce(p_guest_id, ''))
  limit 1;
$$;

grant execute on function public.get_guest_by_id(text) to anon, authenticated;

-- 3. Prevent anonymous users from listing files in public-voices bucket
--    (direct playback URLs still work because the bucket is public, but .list() is blocked for anon)
drop policy if exists "public_voices_read" on storage.objects;

drop policy if exists "public_voices_read_admin" on storage.objects;
create policy "public_voices_read_admin"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'public-voices' and (select auth.uid()) is not null);
