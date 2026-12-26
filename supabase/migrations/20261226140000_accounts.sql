-- Accounts of Bentolino: who somebody is, what they reached in the games, and their photo.
-- Every table is closed. A signed-in person reaches their own row and nothing else.

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  -- Shown to others in an online room, so as short as there.
  name text not null check (char_length(name) between 1 and 16),
  -- One of the pictures of the site, see `profile.ts`.
  picture text check (picture ~ '^pic-[a-z]{1,20}$'),
  -- When the photo was last changed, or null without a photo.
  photo_updated_at timestamptz,
  -- When they said to be 16 or older and to accept the privacy text. No row can exist without it.
  agreed_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

comment on table public.profiles is 'The details of a person. Only they can see them.';

create table public.saves (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  -- The same keys and texts as in the storage of the browser, see `play-data-sync.ts`.
  entries jsonb not null default '{}'
    check (jsonb_typeof(entries) = 'object' and octet_length(entries::text) <= 524288),
  -- Goes up by one with every change, so that two devices never overwrite each other unseen.
  revision integer not null default 1 check (revision > 0),
  updated_at timestamptz not null default now()
);

comment on table public.saves is 'The results of a person in the games.';

alter table public.profiles enable row level security;
alter table public.saves enable row level security;

revoke all on public.profiles, public.saves from anon, authenticated;
grant select on public.profiles, public.saves to authenticated;
grant insert (id, name, picture) on public.profiles to authenticated;
grant update (name, picture, photo_updated_at) on public.profiles to authenticated;
grant insert (user_id, entries, revision) on public.saves to authenticated;
grant update (entries, revision) on public.saves to authenticated;

create policy "People see their own profile" on public.profiles
  for select to authenticated using (id = (select auth.uid()));

create policy "People make their own profile" on public.profiles
  for insert to authenticated with check (id = (select auth.uid()));

create policy "People change their own profile" on public.profiles
  for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "People see their own results" on public.saves
  for select to authenticated using (user_id = (select auth.uid()));

create policy "People save their own results" on public.saves
  for insert to authenticated with check (user_id = (select auth.uid()));

create policy "People change their own results" on public.saves
  for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create function public.touch_save() returns trigger
  language plpgsql
  set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger touch_save before update on public.saves
  for each row execute function public.touch_save();

-- Everybody can remove themselves. The rows above go along. The photo is removed by the site first,
-- because a file can only be deleted through the storage service.
create function public.delete_own_account() returns void
  language sql
  security definer
  set search_path = ''
as $$
  delete from auth.users where id = auth.uid();
$$;

revoke all on function public.delete_own_account() from public, anon;
grant execute on function public.delete_own_account() to authenticated;

-- One small photo for each person, in a folder with their own id. Nobody else can open it.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', false, 204800, array['image/jpeg']);

create policy "People see their own photo" on storage.objects
  for select to authenticated
  using (bucket_id = 'photos' and name = (select auth.uid())::text || '/photo.jpg');

create policy "People add their own photo" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'photos' and name = (select auth.uid())::text || '/photo.jpg');

create policy "People replace their own photo" on storage.objects
  for update to authenticated
  using (bucket_id = 'photos' and name = (select auth.uid())::text || '/photo.jpg')
  with check (bucket_id = 'photos' and name = (select auth.uid())::text || '/photo.jpg');

create policy "People remove their own photo" on storage.objects
  for delete to authenticated
  using (bucket_id = 'photos' and name = (select auth.uid())::text || '/photo.jpg');
