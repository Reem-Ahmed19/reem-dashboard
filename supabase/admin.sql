-- ─────────────────────────────────────────────────────────────
--  Dashboard permissions: run this ONCE in Supabase → SQL Editor,
--  AFTER the portfolio's schema.sql and seed.sql.
--
--  It makes you the only person who can change the website:
--    · visitors can still only READ content and SEND messages
--    · signed-in admins (you) can add / edit / delete everything,
--      read the inbox, and upload images & videos
-- ─────────────────────────────────────────────────────────────

-- 1. who is an admin
create table if not exists admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text,
  created_at timestamptz default now()
);
alter table admins enable row level security;
drop policy if exists "admins can see admins" on admins;
create policy "admins can see admins" on admins for select to authenticated using (user_id = auth.uid());

create or replace function is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from admins where user_id = auth.uid());
$$;

-- 2. small additions the dashboard uses
alter table pages add column if not exists script text;              -- handwritten line over the title
alter table contact_messages add column if not exists is_read boolean default false;

-- 3. admins can write every content table
do $$
declare t text;
begin
  foreach t in array array['profile','pages','categories','projects','services','skills','experience','education','process_steps']
  loop
    execute format('drop policy if exists "admin insert" on %I', t);
    execute format('drop policy if exists "admin update" on %I', t);
    execute format('drop policy if exists "admin delete" on %I', t);
    execute format('create policy "admin insert" on %I for insert to authenticated with check (is_admin())', t);
    execute format('create policy "admin update" on %I for update to authenticated using (is_admin()) with check (is_admin())', t);
    execute format('create policy "admin delete" on %I for delete to authenticated using (is_admin())', t);
  end loop;
end $$;

-- 4. admins can read, mark and delete messages (visitors still only send)
drop policy if exists "admin read messages" on contact_messages;
drop policy if exists "admin update messages" on contact_messages;
drop policy if exists "admin delete messages" on contact_messages;
create policy "admin read messages" on contact_messages for select to authenticated using (is_admin());
create policy "admin update messages" on contact_messages for update to authenticated using (is_admin()) with check (is_admin());
create policy "admin delete messages" on contact_messages for delete to authenticated using (is_admin());

-- 5. storage bucket for images, videos and your CV (public to read, admin to write)
insert into storage.buckets (id, name, public) values ('media', 'media', true)
on conflict (id) do update set public = true;

drop policy if exists "media public read" on storage.objects;
drop policy if exists "media admin insert" on storage.objects;
drop policy if exists "media admin update" on storage.objects;
drop policy if exists "media admin delete" on storage.objects;
create policy "media public read" on storage.objects for select using (bucket_id = 'media');
create policy "media admin insert" on storage.objects for insert to authenticated with check (bucket_id = 'media' and is_admin());
create policy "media admin update" on storage.objects for update to authenticated using (bucket_id = 'media' and is_admin());
create policy "media admin delete" on storage.objects for delete to authenticated using (bucket_id = 'media' and is_admin());

-- ─────────────────────────────────────────────────────────────
-- 6. MAKE YOURSELF ADMIN
--    First create your login: Supabase → Authentication → Users → "Add user"
--    (email + password, tick "Auto confirm"). Then run this line with YOUR email:
--
--    insert into admins (user_id, email)
--    select id, email from auth.users where email = 'reemahmedsalman48@gmail.com';
-- ─────────────────────────────────────────────────────────────
