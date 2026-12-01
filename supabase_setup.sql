-- ============================================================================
-- Designbyanup Portfolio — Supabase Setup SQL
-- Run this once in your Supabase Dashboard -> SQL Editor -> New Query
-- ============================================================================

-- 1. Site Settings Table (Hero, Profile, Resume, Contact Info)
create table if not exists public.site_settings (
  id integer primary key default 1,
  hero_bg_url text,
  hero_roles text,
  profile_img_url text,
  resume_url text,
  about_bio_1 text,
  about_bio_2 text,
  email text,
  phone text,
  address text,
  updated_at timestamptz default now()
);

insert into public.site_settings (id, hero_roles, email, phone, address)
values (
  1,
  'GRAPHIC DESIGNER, MOTION GRAPHIC DESIGNER, CREATIVE DESIGNER, E-COMMERCE DESIGNER',
  'anupdesigner587@gmail.com',
  '9560859654',
  'New Delhi'
)
on conflict (id) do nothing;

-- 2. Dynamic Portfolio Items Table
create table if not exists public.portfolio_items (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null,
  media_type text not null default 'image', -- 'image' | 'video' | 'emailer' | 'gallery'
  media_url text not null,
  slides jsonb default '[]'::jsonb,
  show_in_all boolean default true,
  created_at timestamptz default now()
);

-- 3. Enable Row Level Security (RLS) & Grant Table Access
alter table public.site_settings enable row level security;
alter table public.portfolio_items enable row level security;

grant usage on schema public to anon, authenticated;
grant select on public.site_settings, public.portfolio_items to anon;
grant all on public.site_settings, public.portfolio_items to authenticated;

-- Public Read Access
create policy "Public can read site_settings"
  on public.site_settings for select
  using (true);

create policy "Public can read portfolio_items"
  on public.portfolio_items for select
  using (true);

grant insert on public.portfolio_items to anon;
create policy "Public can submit contact messages"
  on public.portfolio_items for insert
  to anon
  with check (media_type = 'contact_message');

-- Authenticated Admin Write Access
create policy "Admin can update site_settings"
  on public.site_settings for all
  to authenticated
  using (true)
  with check (true);

create policy "Admin can manage portfolio_items"
  on public.portfolio_items for all
  to authenticated
  using (true)
  with check (true);

-- 4. Public Storage Bucket for Portfolio Media (Images, Videos, Resume PDF)
insert into storage.buckets (id, name, public, file_size_limit)
values ('portfolio-media', 'portfolio-media', true, 52428800)
on conflict (id) do update set file_size_limit = 52428800;

create policy "Public can view portfolio-media"
  on storage.objects for select
  using (bucket_id = 'portfolio-media');

create policy "Authenticated can upload portfolio-media"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'portfolio-media');

create policy "Authenticated can update portfolio-media"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'portfolio-media');

create policy "Authenticated can delete portfolio-media"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'portfolio-media');
