create table if not exists public.profiles (
  id uuid references auth.users on delete cascade primary key,
  display_name text,
  created_at timestamptz default now()
);

create table if not exists public.progress (
  user_id uuid references auth.users on delete cascade primary key,
  current_world int default 1,
  current_page int default 1,
  completed_pages text[] default '{}',
  total_rewinds int default 0,
  total_play_seconds int default 0,
  updated_at timestamptz default now()
);

alter table public.profiles enable row level security;
alter table public.progress enable row level security;

create policy "Kendi profilini oku" on public.profiles
  for select using (auth.uid() = id);
create policy "Kendi profilini yaz" on public.profiles
  for insert with check (auth.uid() = id);
create policy "Kendi profilini güncelle" on public.profiles
  for update using (auth.uid() = id);

create policy "Kendi ilerlemeni oku" on public.progress
  for select using (auth.uid() = user_id);
create policy "Kendi ilerlemeni yaz" on public.progress
  for insert with check (auth.uid() = user_id);
create policy "Kendi ilerlemeni güncelle" on public.progress
  for update using (auth.uid() = user_id);