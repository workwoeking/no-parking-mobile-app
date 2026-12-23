-- =============================================================================
-- Smart Parking Management App - Supabase PostgreSQL Schema & RLS Policies
-- Run this script once in your Supabase Dashboard -> SQL Editor
-- =============================================================================

-- 1. Extensions
create extension if not exists pgcrypto;

-- 2. Vehicles Table
create table if not exists public.vehicles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  vehicle_number text not null,
  owner_name text not null,
  mobile_number text not null,
  vehicle_type text not null check (
    vehicle_type in (
      'Two Wheeler',
      'Three Wheeler',
      'Four Wheeler',
      'SUV',
      'Truck',
      'Bus',
      'Other'
    )
  ),
  vehicle_brand text not null,
  vehicle_model text not null,
  vehicle_color text not null,
  total_owners integer not null default 1 check (total_owners >= 1 and total_owners <= 20),
  additional_owners jsonb not null default '[]'::jsonb,
  qr_code_id text not null unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint vehicles_user_vehicle_number_unique unique (user_id, vehicle_number)
);

-- 3. QR Scan Logs Table (tracks QR Scans Today and audit history)
create table if not exists public.qr_scan_logs (
  id uuid primary key default gen_random_uuid(),
  vehicle_id uuid not null references public.vehicles(id) on delete cascade,
  qr_code_id text not null,
  scanned_by uuid not null default auth.uid() references auth.users(id) on delete cascade,
  scanned_at timestamptz not null default now()
);

-- 4. Indexes for fast lookup, dashboard aggregation, and search
create index if not exists idx_vehicles_user_id on public.vehicles (user_id);
create index if not exists idx_vehicles_vehicle_number on public.vehicles (vehicle_number);
create index if not exists idx_vehicles_vehicle_type on public.vehicles (vehicle_type);
create index if not exists idx_vehicles_created_at on public.vehicles (created_at desc);
create index if not exists idx_qr_scan_logs_vehicle_id on public.qr_scan_logs (vehicle_id);
create index if not exists idx_qr_scan_logs_scanned_by_at on public.qr_scan_logs (scanned_by, scanned_at desc);

-- 5. Automatic updated_at trigger (SECURITY INVOKER, locked search_path)
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_vehicles_updated_at on public.vehicles;
create trigger set_vehicles_updated_at
  before update on public.vehicles
  for each row
  execute function public.handle_updated_at();

-- 6. Explicit Data API Grants for authenticated role
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.vehicles to authenticated;
grant select, insert, delete on public.qr_scan_logs to authenticated;

-- 7. Enable Row Level Security (RLS)
alter table public.vehicles enable row level security;
alter table public.qr_scan_logs enable row level security;

-- 8. RLS Policies for public.vehicles (TO authenticated + ownership predicate)
drop policy if exists "Users can view their own vehicles" on public.vehicles;
create policy "Users can view their own vehicles"
  on public.vehicles
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can insert their own vehicles" on public.vehicles;
create policy "Users can insert their own vehicles"
  on public.vehicles
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own vehicles" on public.vehicles;
create policy "Users can update their own vehicles"
  on public.vehicles
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their own vehicles" on public.vehicles;
create policy "Users can delete their own vehicles"
  on public.vehicles
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- 9. RLS Policies for public.qr_scan_logs (TO authenticated + ownership predicate)
drop policy if exists "Users can view their own scan logs" on public.qr_scan_logs;
create policy "Users can view their own scan logs"
  on public.qr_scan_logs
  for select
  to authenticated
  using ((select auth.uid()) = scanned_by);

drop policy if exists "Users can insert their own scan logs" on public.qr_scan_logs;
create policy "Users can insert their own scan logs"
  on public.qr_scan_logs
  for insert
  to authenticated
  with check (
    (select auth.uid()) = scanned_by
    and exists (
      select 1
      from public.vehicles v
      where v.id = vehicle_id
        and v.user_id = (select auth.uid())
    )
  );

drop policy if exists "Users can delete their own scan logs" on public.qr_scan_logs;
create policy "Users can delete their own scan logs"
  on public.qr_scan_logs
  for delete
  to authenticated
  using ((select auth.uid()) = scanned_by);

-- =============================================================================
-- 10. App Licenses Table (DD-MM-YYYY format, e.g. 23-12-2026 to 24-12-2026)
-- =============================================================================
create table if not exists public.app_licenses (
  id uuid primary key default gen_random_uuid(),
  -- Leave user_id NULL for an app-wide license, or set a specific staff auth.users.id
  user_id uuid unique references auth.users(id) on delete cascade,
  license_key text not null unique,
  start_date text not null check (start_date ~ '^\d{2}-\d{2}-\d{4}$'),
  end_date text not null check (end_date ~ '^\d{2}-\d{2}-\d{4}$'),
  is_active boolean not null default true,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists set_app_licenses_updated_at on public.app_licenses;
create trigger set_app_licenses_updated_at
  before update on public.app_licenses
  for each row
  execute function public.handle_updated_at();

-- Staff can ONLY read licenses (never insert/update/delete from mobile app)
grant select on public.app_licenses to authenticated;
alter table public.app_licenses enable row level security;

drop policy if exists "Authenticated users can read applicable license" on public.app_licenses;
create policy "Authenticated users can read applicable license"
  on public.app_licenses
  for select
  to authenticated
  using (user_id is null or (select auth.uid()) = user_id);

-- Server-time License Validation RPC (uses IST server date so phone clock changes cannot bypass)
create or replace function public.check_app_license()
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_today date := (now() at time zone 'Asia/Kolkata')::date;
  v_today_str text := to_char((now() at time zone 'Asia/Kolkata')::date, 'DD-MM-YYYY');
  v_lic record;
  v_start date;
  v_end date;
begin
  -- Prefer user-specific license; fall back to global license (user_id is null)
  select *
  into v_lic
  from public.app_licenses
  where user_id = (select auth.uid()) or user_id is null
  order by (user_id is not null) desc, updated_at desc
  limit 1;

  if not found then
    return jsonb_build_object(
      'valid', false,
      'status', 'missing',
      'server_date', v_today_str,
      'message', 'No active license found for this account. Please contact administrator.'
    );
  end if;

  v_start := to_date(v_lic.start_date, 'DD-MM-YYYY');
  v_end := to_date(v_lic.end_date, 'DD-MM-YYYY');

  if not v_lic.is_active then
    return jsonb_build_object(
      'valid', false,
      'status', 'inactive',
      'license_key', v_lic.license_key,
      'start_date', v_lic.start_date,
      'end_date', v_lic.end_date,
      'server_date', v_today_str,
      'message', 'Your app license has been deactivated by the administrator.'
    );
  end if;

  if v_today < v_start then
    return jsonb_build_object(
      'valid', false,
      'status', 'not_started',
      'license_key', v_lic.license_key,
      'start_date', v_lic.start_date,
      'end_date', v_lic.end_date,
      'server_date', v_today_str,
      'message', 'Your license is not active yet. Valid from ' || v_lic.start_date || ' to ' || v_lic.end_date || '.'
    );
  end if;

  if v_today >= v_end then
    return jsonb_build_object(
      'valid', false,
      'status', 'expired',
      'license_key', v_lic.license_key,
      'start_date', v_lic.start_date,
      'end_date', v_lic.end_date,
      'server_date', v_today_str,
      'message', 'Your license expired on ' || v_lic.end_date || '. Please renew to continue using the app.'
    );
  end if;

  return jsonb_build_object(
    'valid', true,
    'status', 'active',
    'license_key', v_lic.license_key,
    'start_date', v_lic.start_date,
    'end_date', v_lic.end_date,
    'server_date', v_today_str,
    'days_remaining', (v_end - v_today),
    'message', 'License is active.'
  );
end;
$$;

grant execute on function public.check_app_license() to authenticated;

-- Default global license row (edit dates anytime in Supabase Table Editor -> app_licenses)
insert into public.app_licenses (user_id, license_key, start_date, end_date, is_active, notes)
values (null, 'SPK-MAIN-2026', '23-12-2026', '24-12-2026', true, 'Smart Parking App License')
on conflict (license_key) do nothing;

-- Enable Realtime on app_licenses so license updates take effect instantly in the app
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'app_licenses'
  ) then
    alter publication supabase_realtime add table public.app_licenses;
  end if;
end $$;

notify pgrst, 'reload schema';
