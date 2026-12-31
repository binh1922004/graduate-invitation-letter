-- 1. Enforce one RSVP and one Voice Message per guest_id at the database level.
--    Remove any earlier test duplicates (keeping the most recent) before creating unique indexes.
delete from public.rsvps a
using public.rsvps b
where a.guest_id is not null
  and a.guest_id = b.guest_id
  and a.created_at < b.created_at;

delete from public.voice_messages a
using public.voice_messages b
where a.guest_id is not null
  and a.guest_id = b.guest_id
  and a.created_at < b.created_at;

create unique index if not exists uq_rsvps_guest_id
  on public.rsvps (guest_id)
  where (guest_id is not null);

create unique index if not exists uq_voice_messages_guest_id
  on public.voice_messages (guest_id)
  where (guest_id is not null);

-- 2. Check whether a specific guest (by UUID) has already confirmed RSVP or sent a voice wish.
--    Returns only status metadata for that exact guest_id (never exposes private audio or other guests).
create or replace function public.get_guest_status(p_guest_id text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_rsvp record;
  v_voice_count integer;
  v_last_voice_visibility text;
begin
  if p_guest_id is null or char_length(trim(p_guest_id)) = 0 then
    return null;
  end if;

  select attending, guest_count, note, created_at
  into v_rsvp
  from public.rsvps
  where guest_id = p_guest_id
  order by created_at desc
  limit 1;

  select count(*)::integer
  into v_voice_count
  from public.voice_messages
  where guest_id = p_guest_id;

  select visibility
  into v_last_voice_visibility
  from public.voice_messages
  where guest_id = p_guest_id
  order by created_at desc
  limit 1;

  return jsonb_build_object(
    'hasRsvp', v_rsvp is not null,
    'attending', coalesce(v_rsvp.attending, null),
    'guestCount', coalesce(v_rsvp.guest_count, 1),
    'note', coalesce(v_rsvp.note, ''),
    'voiceCount', coalesce(v_voice_count, 0),
    'lastVoiceVisibility', v_last_voice_visibility
  );
end;
$$;

grant execute on function public.get_guest_status(text) to anon, authenticated;
