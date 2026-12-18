-- Habsan initial database schema
-- Run this whole file in Supabase SQL Editor. It is safe to run once on a new project.
-- Customer accounts are created with role='customer'. Never allow public signup to assign staff.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  company_name text,
  phone text,
  role text not null default 'customer' check (role in ('customer','staff','admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.is_habsan_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('staff','admin')
  );
$$;

create or replace function public.handle_new_habsan_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, company_name, phone, role)
  values (
    new.id,
    nullif(new.raw_user_meta_data->>'full_name',''),
    nullif(new.raw_user_meta_data->>'company_name',''),
    nullif(new.raw_user_meta_data->>'phone',''),
    'customer'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_habsan on auth.users;
create trigger on_auth_user_created_habsan
  after insert on auth.users
  for each row execute procedure public.handle_new_habsan_user();

alter table public.profiles enable row level security;
drop policy if exists "Users read own profile or staff read all" on public.profiles;
create policy "Users read own profile or staff read all"
  on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_habsan_staff());

drop policy if exists "Users update own non-role profile fields" on public.profiles;
create policy "Users update own non-role profile fields"
  on public.profiles for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid() and role = 'customer');

create table if not exists public.shipments (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles(id) on delete restrict,
  reference text not null unique,
  goods_description text not null,
  origin text,
  destination text,
  status text not null default 'Received',
  estimated_arrival date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.quotations (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles(id) on delete restrict,
  reference text not null unique,
  service text not null,
  goods_description text,
  currency text not null default 'NGN',
  total_amount numeric(14,2) not null default 0 check (total_amount >= 0),
  status text not null default 'Draft',
  valid_until date,
  created_at timestamptz not null default now()
);

create table if not exists public.shipment_events (
  id uuid primary key default gen_random_uuid(),
  shipment_id uuid not null references public.shipments(id) on delete cascade,
  status text not null,
  notes text,
  event_at timestamptz not null default now(),
  created_by uuid references public.profiles(id) on delete set null
);

create table if not exists public.customer_documents (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles(id) on delete restrict,
  shipment_id uuid references public.shipments(id) on delete set null,
  file_name text not null,
  storage_path text not null unique,
  document_type text,
  created_at timestamptz not null default now()
);

alter table public.shipments enable row level security;
alter table public.quotations enable row level security;
alter table public.shipment_events enable row level security;
alter table public.customer_documents enable row level security;

drop policy if exists "Customers read own shipments and staff read all" on public.shipments;
create policy "Customers read own shipments and staff read all"
on public.shipments for select to authenticated
using (customer_id = auth.uid() or public.is_habsan_staff());

drop policy if exists "Staff manage shipments" on public.shipments;
create policy "Staff manage shipments"
on public.shipments for all to authenticated
using (public.is_habsan_staff()) with check (public.is_habsan_staff());

drop policy if exists "Customers read own quotations and staff read all" on public.quotations;
create policy "Customers read own quotations and staff read all"
on public.quotations for select to authenticated
using (customer_id = auth.uid() or public.is_habsan_staff());

drop policy if exists "Staff manage quotations" on public.quotations;
create policy "Staff manage quotations"
on public.quotations for all to authenticated
using (public.is_habsan_staff()) with check (public.is_habsan_staff());

drop policy if exists "Customers read events for own shipments and staff read all" on public.shipment_events;
create policy "Customers read events for own shipments and staff read all"
on public.shipment_events for select to authenticated
using (
  public.is_habsan_staff()
  or exists (select 1 from public.shipments s
             where s.id = shipment_id and s.customer_id = auth.uid())
);

drop policy if exists "Staff manage shipment events" on public.shipment_events;
create policy "Staff manage shipment events"
on public.shipment_events for all to authenticated
using (public.is_habsan_staff()) with check (public.is_habsan_staff());

drop policy if exists "Customers read own document records and staff read all" on public.customer_documents;
create policy "Customers read own document records and staff read all"
on public.customer_documents for select to authenticated
using (customer_id = auth.uid() or public.is_habsan_staff());

drop policy if exists "Staff manage document records" on public.customer_documents;
create policy "Staff manage document records"
on public.customer_documents for all to authenticated
using (public.is_habsan_staff()) with check (public.is_habsan_staff());

-- Private bucket. Files are stored under a folder named with the customer's auth user UUID.
insert into storage.buckets (id, name, public)
values ('habsan-private-documents', 'habsan-private-documents', false)
on conflict (id) do update set public = false;

drop policy if exists "Customer read own Habsan files or staff read all" on storage.objects;
create policy "Customer read own Habsan files or staff read all"
on storage.objects for select to authenticated
using (
  bucket_id = 'habsan-private-documents'
  and ((storage.foldername(name))[1] = auth.uid()::text or public.is_habsan_staff())
);

drop policy if exists "Customer upload into own Habsan folder or staff upload" on storage.objects;
create policy "Customer upload into own Habsan folder or staff upload"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'habsan-private-documents'
  and ((storage.foldername(name))[1] = auth.uid()::text or public.is_habsan_staff())
);

drop policy if exists "Staff update Habsan files" on storage.objects;
create policy "Staff update Habsan files"
on storage.objects for update to authenticated
using (bucket_id = 'habsan-private-documents' and public.is_habsan_staff())
with check (bucket_id = 'habsan-private-documents' and public.is_habsan_staff());

drop policy if exists "Staff delete Habsan files" on storage.objects;
create policy "Staff delete Habsan files"
on storage.objects for delete to authenticated
using (bucket_id = 'habsan-private-documents' and public.is_habsan_staff());

-- IMPORTANT: After creating a staff account through Auth, promote it manually:
-- update public.profiles set role = 'admin' where id = 'AUTH-USER-UUID';
-- Do not expose this role change to public signup or customer-facing forms.
