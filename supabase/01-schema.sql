-- ============ EXTENSION FOR OVERLAP PROTECTION ============
create extension if not exists btree_gist with schema extensions;

-- ============ TABLES ============
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  phone text,
  role text not null default 'client' check (role in ('client', 'admin')),
  created_at timestamptz not null default now()
);

create table public.services (
  id bigint generated always as identity primary key,
  name text not null,
  description text,
  price_kzt integer not null check (price_kzt >= 0),
  duration_min integer not null check (duration_min between 5 and 480),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.barbers (
  id bigint generated always as identity primary key,
  name text not null,
  role_title text,
  experience text,
  photo_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Working hours: one row = one working weekday (1 = Monday ... 7 = Sunday).
-- No row for a weekday means a day off.
create table public.barber_schedules (
  id bigint generated always as identity primary key,
  barber_id bigint not null references public.barbers (id) on delete cascade,
  weekday smallint not null check (weekday between 1 and 7),
  start_time time not null,
  end_time time not null,
  check (end_time > start_time),
  unique (barber_id, weekday)
);

create table public.appointments (
  id uuid primary key default gen_random_uuid(),
  barber_id bigint not null references public.barbers (id),
  service_id bigint not null references public.services (id),
  client_id uuid references public.profiles (id) on delete set null,
  client_name text not null,
  client_phone text not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  price_kzt integer not null check (price_kzt >= 0),
  status text not null default 'confirmed'
    check (status in ('confirmed', 'completed', 'cancelled', 'no_show')),
  created_at timestamptz not null default now(),
  check (ends_at > starts_at),
  -- MAIN PROTECTION: one barber cannot have two active appointments
  -- whose time ranges overlap.
  constraint appointments_no_overlap exclude using gist (
    barber_id with =,
    tstzrange(starts_at, ends_at, '[)') with &&
  ) where (status = 'confirmed')
);

create table public.reviews (
  id bigint generated always as identity primary key,
  client_id uuid references public.profiles (id) on delete set null,
  barber_id bigint references public.barbers (id) on delete set null,
  author_name text not null,
  rating smallint not null check (rating between 1 and 5),
  text text not null check (char_length(text) <= 1000),
  is_published boolean not null default false,
  created_at timestamptz not null default now()
);

-- ============ INDEXES ============
create index appointments_client_idx on public.appointments (client_id);
create index appointments_starts_idx on public.appointments (starts_at);
create index appointments_service_idx on public.appointments (service_id);
create index schedules_barber_idx on public.barber_schedules (barber_id);
create index reviews_barber_idx on public.reviews (barber_id);

-- ============ FUNCTIONS ============
create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  );
$$;

-- Creates a profile on sign-up. The role is always 'client'.
-- (Replaced by the length-limited version in 03-auth-cancel.sql.)
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, phone)
  values (
    new.id,
    new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'phone'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============ GRANTS ============
grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;

grant select on public.services, public.barbers,
  public.barber_schedules, public.reviews to anon, authenticated;

grant select on public.profiles, public.appointments to authenticated;
grant update (full_name, phone) on public.profiles to authenticated;

grant insert, update, delete on public.services, public.barbers,
  public.barber_schedules to authenticated;
grant insert, update, delete on public.reviews to authenticated;
grant update, delete on public.appointments to authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- ============ ROW LEVEL SECURITY ============
alter table public.profiles enable row level security;
alter table public.services enable row level security;
alter table public.barbers enable row level security;
alter table public.barber_schedules enable row level security;
alter table public.appointments enable row level security;
alter table public.reviews enable row level security;

-- profiles
create policy "profiles: читать свой или админ" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or public.is_admin());

create policy "profiles: менять свой" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- services
create policy "services: читают все активные" on public.services
  for select to anon, authenticated
  using (is_active or public.is_admin());

create policy "services: админ управляет" on public.services
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- barbers
create policy "barbers: читают все активные" on public.barbers
  for select to anon, authenticated
  using (is_active or public.is_admin());

create policy "barbers: админ управляет" on public.barbers
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- barber_schedules
create policy "schedules: читают все" on public.barber_schedules
  for select to anon, authenticated
  using (true);

create policy "schedules: админ управляет" on public.barber_schedules
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- appointments (created only through create_appointment; a client sees only their own)
create policy "appointments: читать свои или админ" on public.appointments
  for select to authenticated
  using (client_id = (select auth.uid()) or public.is_admin());

create policy "appointments: админ меняет" on public.appointments
  for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "appointments: админ удаляет" on public.appointments
  for delete to authenticated
  using (public.is_admin());

-- reviews
create policy "reviews: читать опубликованные, свои или админ" on public.reviews
  for select to anon, authenticated
  using (is_published or client_id = (select auth.uid()) or public.is_admin());

create policy "reviews: писать от своего имени" on public.reviews
  for insert to authenticated
  with check (client_id = (select auth.uid()) and is_published = false);

create policy "reviews: админ меняет" on public.reviews
  for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "reviews: админ удаляет" on public.reviews
  for delete to authenticated
  using (public.is_admin());