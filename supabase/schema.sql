-- Aqua Gold Water Plant — Supabase PostgreSQL Schema
-- Run this script once in your Supabase Dashboard -> SQL Editor.

-- 1. Customers table
create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null default '',
  rate numeric(10, 2) not null check (rate > 0),
  created_at timestamptz not null default now()
);

-- 2. Daily refill, return & payment ledger entries table
create table if not exists public.entries (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers(id) on delete cascade,
  date date not null,
  refills integer not null default 0 check (refills >= 0),
  empty_bottles integer not null default 0 check (empty_bottles >= 0),
  rate numeric(10, 2) not null check (rate > 0),
  amount_paid numeric(10, 2) not null default 0 check (amount_paid >= 0),
  daily_total numeric(12, 2) not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_entries_customer_date
  on public.entries (customer_id, date asc, created_at asc);

-- 3. Row Level Security (RLS)
-- Enable RLS and allow access for the internal admin client using the anon key.
-- (If you add Supabase Auth later, tighten these policies to `authenticated` users.)
alter table public.customers enable row level security;
alter table public.entries enable row level security;

drop policy if exists "Allow all operations on customers" on public.customers;
create policy "Allow all operations on customers"
  on public.customers
  for all
  using (true)
  with check (true);

drop policy if exists "Allow all operations on entries" on public.entries;
create policy "Allow all operations on entries"
  on public.entries
  for all
  using (true)
  with check (true);
