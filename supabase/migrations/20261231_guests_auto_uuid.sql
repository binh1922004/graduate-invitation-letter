-- Let Postgres automatically generate a UUID for every new guest row
alter table public.guests
  alter column id set default gen_random_uuid()::text;
