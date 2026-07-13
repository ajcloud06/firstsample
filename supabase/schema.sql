-- =============================================================================
-- BookSlot — schema + Row Level Security
--
-- Drop-and-recreate: safe to re-run, no production data depends on this yet.
-- Run once in the Supabase SQL Editor (Dashboard -> SQL Editor -> New query).
--
-- Tenant model: a "barber" is its own tenant. Every barber-owned child table
-- carries barber_profile_id directly, and RLS scopes every row to
-- barber_profiles.user_id = auth.uid(). Clients (the people booking
-- appointments) are a second, separate identity: client_profiles is their own
-- account, independent of any barber; a barber's own `clients` roster row can
-- optionally link to a real client account via clients.user_id, but doesn't
-- have to (walk-ins stay unlinked).
-- =============================================================================

drop view if exists barber_public_ratings;
drop table if exists reviews cascade;
drop table if exists appointments cascade;
drop table if exists client_profiles cascade;
drop table if exists clients cascade;
drop table if exists closures cascade;
drop table if exists services cascade;
drop table if exists barbers cascade;
drop table if exists barber_profiles cascade;

create extension if not exists pgcrypto;
create extension if not exists btree_gist;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table barber_profiles (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null unique references auth.users (id) on delete cascade,
  business_name text not null,
  bio           text,
  category      text,
  phone         text,
  address       text,
  avatar_url    text,
  published_at  timestamptz,
  -- Basic daily working hours, independently adjustable per barber (each
  -- barber is its own tenant — no shared "shop hours" concept). First pass:
  -- one window, no day-of-week/breaks yet.
  open_time     time not null default '09:00',
  close_time    time not null default '18:00',
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint barber_profiles_hours_check check (close_time > open_time)
);

create table services (
  id               uuid primary key default gen_random_uuid(),
  barber_profile_id uuid not null references barber_profiles (id) on delete cascade,
  name             text not null,
  description      text,
  duration_minutes integer not null check (duration_minutes > 0 and duration_minutes <= 600),
  price            numeric(10, 2) not null check (price >= 0),
  active           boolean not null default true,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

-- Staff members at a shop — shop-managed records with no login of their own
-- (the barber_profiles owner manages them, same as services/clients). When a
-- shop has none, the shop itself is treated as the sole "barber" using
-- barber_profiles.open_time/close_time, exactly as before this table existed.
create table barbers (
  id                uuid primary key default gen_random_uuid(),
  barber_profile_id uuid not null references barber_profiles (id) on delete cascade,
  name              text not null,
  role              text,
  photo_path        text,
  open_time         time not null default '09:00',
  close_time        time not null default '18:00',
  active            boolean not null default true,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  constraint barbers_hours_check check (close_time > open_time)
);

-- A closed date range — vacation, a day off, a holiday. barber_id null means
-- the whole shop is closed that range; set means just that staff member. A
-- UX-level availability filter only (the client-facing slot generation
-- respects it) — it doesn't touch appointments or the exclusion constraint,
-- so a barber can still manually book through their own closure if needed.
create table closures (
  id                uuid primary key default gen_random_uuid(),
  barber_profile_id uuid not null references barber_profiles (id) on delete cascade,
  barber_id         uuid references barbers (id) on delete cascade,
  start_date        date not null,
  end_date          date not null,
  reason            text,
  created_at        timestamptz not null default now(),
  constraint closures_date_range_check check (end_date >= start_date)
);

-- A barber's own customer roster. Not necessarily tied to a real account —
-- user_id is nullable so a barber can log a walk-in client by hand. When a
-- real client (client_profiles) books with this barber, this row can be
-- linked via user_id (future booking-flow work; not wired up yet).
create table clients (
  id               uuid primary key default gen_random_uuid(),
  barber_profile_id uuid not null references barber_profiles (id) on delete cascade,
  user_id          uuid references auth.users (id) on delete set null,
  name             text not null,
  email            text,
  phone            text,
  notes            text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  -- A client can only have one roster row per barber (Postgres unique
  -- constraints allow unlimited NULLs, so barber-added walk-ins with no
  -- user_id are unaffected).
  constraint clients_barber_user_uq unique (barber_profile_id, user_id)
);

-- A client's own account — separate from any specific barber's `clients`
-- roster row. One row per signed-up client, regardless of which barbers they
-- end up booking with. phone is nullable: null until the mandatory
-- post-signup "add your phone" step is completed (see CompleteProfilePage).
create table client_profiles (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null unique references auth.users (id) on delete cascade,
  name       text not null,
  phone      text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Tenant isolation for client_id/service_id below relies on RLS alone, not a
-- schema-level guarantee (no composite FKs). At our current scale (simple RLS
-- policies, single-tenant-per-request, low write volume) an RLS bug is an
-- acceptable risk to accept in exchange for a simpler schema. If write volume
-- or attack surface grows, or appointments start being created by a path that
-- bypasses this app's own query construction, reintroduce:
--   unique (id, barber_profile_id) on clients/services, plus
--   foreign key (client_id, barber_profile_id) references clients (id, barber_profile_id)
-- on appointments (and the equivalent for reviews.client_id).
create table appointments (
  id               uuid primary key default gen_random_uuid(),
  barber_profile_id uuid not null references barber_profiles (id) on delete cascade,
  -- Which staff member this booking is with, if the shop has staff. Null
  -- means "the shop itself" (the pre-staff behavior, unchanged) — never
  -- reassignable via UPDATE (see the column-level grant below), only set at
  -- insert time.
  barber_id        uuid references barbers (id) on delete set null,
  client_id        uuid not null references clients (id) on delete cascade,
  service_id       uuid not null references services (id) on delete restrict,
  start_time       timestamptz not null,
  end_time         timestamptz not null,
  status           text not null default 'PENDING'
                     check (status in ('PENDING', 'SCHEDULED', 'CANCELLED')),
  notes            text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  -- Makes two overlapping PENDING/SCHEDULED appointments for the same
  -- "who" (a specific staff member if one is assigned, otherwise the shop
  -- itself) impossible to insert, at the database level — PENDING is
  -- included, not just SCHEDULED, so a slot is held from the moment a client
  -- requests it, not only once a barber confirms it (otherwise two clients
  -- could both go PENDING for the same time and the collision would only
  -- surface confusingly when the barber tries to confirm the second one).
  -- CANCELLED rows are excluded by the WHERE clause, so cancelling frees the
  -- slot again. Keying on coalesce(barber_id, barber_profile_id) means two
  -- different staff at the same shop can legitimately be booked at the same
  -- time — they're different people — while two bookings with the same
  -- staff member (or, staff-less, the same shop) still can't overlap.
  constraint appointments_no_overlap exclude using gist (
    coalesce(barber_id, barber_profile_id) with =,
    tstzrange(start_time, end_time) with &&
  ) where (status in ('PENDING', 'SCHEDULED'))
);

create table reviews (
  id               uuid primary key default gen_random_uuid(),
  barber_profile_id uuid not null references barber_profiles (id) on delete cascade,
  client_id        uuid not null references clients (id) on delete cascade,
  appointment_id   uuid unique references appointments (id) on delete set null,
  rating           integer not null check (rating between 1 and 5),
  comment          text,
  created_at       timestamptz not null default now()
);

create index on services (barber_profile_id);
create index on barbers (barber_profile_id);
create index on closures (barber_profile_id);
create index on closures (barber_id);
create index on clients (barber_profile_id);
create index on clients (user_id);
create index on appointments (barber_profile_id);
create index on appointments (barber_profile_id, start_time);
create index on appointments (barber_id);
create index on appointments (client_id);
create index on reviews (barber_profile_id);

-- ---------------------------------------------------------------------------
-- updated_at trigger
-- ---------------------------------------------------------------------------

create or replace function set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger set_updated_at before update on barber_profiles
  for each row execute function set_updated_at();
create trigger set_updated_at before update on services
  for each row execute function set_updated_at();
create trigger set_updated_at before update on barbers
  for each row execute function set_updated_at();
create trigger set_updated_at before update on clients
  for each row execute function set_updated_at();
create trigger set_updated_at before update on client_profiles
  for each row execute function set_updated_at();
create trigger set_updated_at before update on appointments
  for each row execute function set_updated_at();

-- Scoped to INSERT only (not a bare CHECK) — a CHECK re-validates on every
-- UPDATE too, which would make it impossible to ever cancel an appointment
-- once its start_time has passed. The client-side booking form is the
-- primary guard (instant feedback); this is defense in depth.
create or replace function reject_past_start_time()
returns trigger
language plpgsql
as $$
begin
  if new.start_time <= now() then
    raise exception 'start_time must be in the future';
  end if;
  return new;
end;
$$;

create trigger reject_past_start_time before insert on appointments
  for each row execute function reject_past_start_time();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table barber_profiles  enable row level security;
alter table services         enable row level security;
alter table barbers          enable row level security;
alter table closures         enable row level security;
alter table clients          enable row level security;
alter table client_profiles  enable row level security;
alter table appointments     enable row level security;
alter table reviews          enable row level security;

-- Barbers manage their own everything (unchanged from before).
create policy barber_profiles_owner on barber_profiles
  for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy services_owner on services
  for all
  using (barber_profile_id in (select id from barber_profiles where user_id = auth.uid()))
  with check (barber_profile_id in (select id from barber_profiles where user_id = auth.uid()));

create policy barbers_owner on barbers
  for all
  using (barber_profile_id in (select id from barber_profiles where user_id = auth.uid()))
  with check (barber_profile_id in (select id from barber_profiles where user_id = auth.uid()));

create policy closures_owner on closures
  for all
  using (barber_profile_id in (select id from barber_profiles where user_id = auth.uid()))
  with check (barber_profile_id in (select id from barber_profiles where user_id = auth.uid()));

create policy clients_owner on clients
  for all
  using (barber_profile_id in (select id from barber_profiles where user_id = auth.uid()))
  with check (barber_profile_id in (select id from barber_profiles where user_id = auth.uid()));

create policy appointments_owner on appointments
  for all
  using (barber_profile_id in (select id from barber_profiles where user_id = auth.uid()))
  with check (barber_profile_id in (select id from barber_profiles where user_id = auth.uid()));

create policy reviews_owner on reviews
  for all
  using (barber_profile_id in (select id from barber_profiles where user_id = auth.uid()))
  with check (barber_profile_id in (select id from barber_profiles where user_id = auth.uid()));

-- Clients manage their own account.
create policy client_profiles_owner on client_profiles
  for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- Anyone can browse what they'd need to decide whether to book — shop
-- listings, services, and staff are public-facing directory data, not
-- account data, so unauthenticated visitors can read them too (read-only;
-- owner policies above still govern insert/update/delete, so this doesn't
-- grant barbers' write access to anyone).
create policy barber_profiles_public_read on barber_profiles
  for select to public using (true);

create policy services_public_read on services
  for select to public using (active = true);

create policy barbers_public_read on barbers
  for select to public using (active = true);

-- Public-read like the above — the public booking flow needs this to
-- correctly hide slots on closed days for anonymous visitors too.
create policy closures_public_read on closures
  for select to public using (true);

-- Clients can see and create their own appointments.
create policy appointments_client_select on appointments
  for select to authenticated
  using (client_id in (select id from clients where user_id = auth.uid()));

create policy appointments_client_insert on appointments
  for insert to authenticated
  with check (client_id in (select id from clients where user_id = auth.uid()));

-- Clients can cancel or reschedule their own not-yet-cancelled appointment,
-- but can never write status = 'SCHEDULED' themselves — only a barber (via
-- appointments_owner) can confirm one. A reschedule always lands on PENDING
-- (re-requiring confirmation), a cancel lands on CANCELLED; that's the only
-- two outcomes this policy allows, which is what makes "barber must confirm"
-- an actual guarantee rather than just an app-layer convention.
create policy appointments_client_manage on appointments
  for update to authenticated
  using (
    client_id in (select id from clients where user_id = auth.uid())
    and status in ('PENDING', 'SCHEDULED')
  )
  with check (
    client_id in (select id from clients where user_id = auth.uid())
    and status in ('PENDING', 'CANCELLED')
  );

-- Column-level hardening: neither a barber nor a client can change an
-- appointment's core identity (who/what/where) via UPDATE — only its
-- schedule/status/notes. Without this, the policies above (and the barber's
-- own appointments_owner) technically still permit smuggling in a different
-- service_id/barber_profile_id/client_id in the same UPDATE, since none of
-- their USING/WITH CHECK clauses inspect those columns.
revoke update on appointments from authenticated;
grant update (status, start_time, end_time, notes) on appointments to authenticated;

-- Lets a client create/see their own roster row under any barber (the
-- missing piece the appointments_client_* policies above depend on — without
-- this, a client could never create the clients row that links them to a
-- barber in the first place). Additive to clients_owner: a barber still
-- sees/manages their whole roster regardless.
create policy clients_self_link_insert on clients
  for insert to authenticated
  with check (user_id = auth.uid());

create policy clients_self_select on clients
  for select to authenticated
  using (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- Public ratings view
-- ---------------------------------------------------------------------------

-- Powers the default sort order of the public shop directory without
-- exposing individual review rows (which carry client_id and a free-text
-- comment) to anonymous visitors. Views run with the privileges of their
-- owner rather than the querying role unless declared security_invoker —
-- this one deliberately relies on that default (the owner here is whoever
-- runs this script, which has full table access) so it can read across
-- reviews_owner's RLS and still return a cross-shop aggregate to anon.
create or replace view barber_public_ratings as
select
  barber_profile_id,
  round(avg(rating)::numeric, 2) as avg_rating,
  count(*) as review_count
from reviews
group by barber_profile_id;

grant select on barber_public_ratings to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Storage: staff photos
-- ---------------------------------------------------------------------------

-- Public-read since these are client-facing marketing photos, not private
-- data. Writes are scoped to the owning barber via the folder prefix
-- (barber-photos/<barber_profile_id>/...), the same tenant-scoping pattern
-- used by the table RLS policies above.
insert into storage.buckets (id, name, public)
values ('barber-photos', 'barber-photos', true)
on conflict (id) do nothing;

-- storage.objects is a Supabase-managed system table, not one of the app's
-- own tables dropped-and-recreated at the top of this script — so unlike
-- everything else here, these policies need an explicit drop to make
-- re-running this script idempotent.
drop policy if exists barber_photos_public_read on storage.objects;
drop policy if exists barber_photos_owner_write on storage.objects;
drop policy if exists barber_photos_owner_update on storage.objects;
drop policy if exists barber_photos_owner_delete on storage.objects;

create policy barber_photos_public_read on storage.objects
  for select to public using (bucket_id = 'barber-photos');

create policy barber_photos_owner_write on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'barber-photos'
    and (storage.foldername(name))[1] in (select id::text from barber_profiles where user_id = auth.uid())
  );

create policy barber_photos_owner_update on storage.objects
  for update to authenticated
  using (
    bucket_id = 'barber-photos'
    and (storage.foldername(name))[1] in (select id::text from barber_profiles where user_id = auth.uid())
  );

create policy barber_photos_owner_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'barber-photos'
    and (storage.foldername(name))[1] in (select id::text from barber_profiles where user_id = auth.uid())
  );
