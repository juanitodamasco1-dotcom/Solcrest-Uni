-- ============================================================================
-- Solcrest Public State University (SPSU) — Categorized Supabase Schema
-- ============================================================================
-- Categories:
--   1. Identity & Student Accounts   (student_accounts)
--   2. Academic Enrollment           (student_enrollments)
--   3. Student Support & Registrar   (registrar_tickets)
--   4. Admissions & Scheduling       (admissions_banners, admissions_slots, admissions_applicants)
--   5. Portal CMS                    (portal_cms_settings)
-- ============================================================================

create extension if not exists pgcrypto;

-- Shared trigger function to maintain updated_at timestamps
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ============================================================================
-- CATEGORY 1: IDENTITY & STUDENT ACCOUNTS
-- ============================================================================
create table if not exists public.student_accounts (
  uid text primary key,
  student_id_number text not null unique,
  first_name text not null,
  middle_name text not null default '',
  last_name text not null,
  suffix text not null default '',
  full_name text not null,
  email text not null default '',
  normalized_email text not null default '',
  phone_number text not null default '',
  normalized_phone text not null default '',
  student_type text not null check (student_type in ('freshman', 'continuing')),
  campus text not null check (
    campus in (
      'Solcrest Main Campus',
      'Bayshore Campus',
      'Highland Campus',
      'Eastview Campus'
    )
  ),
  college_code text not null check (
    college_code in (
      'CICTE',
      'CAAS',
      'CBM',
      'COED',
      'CHAS',
      'CCJE',
      'CFNS',
      'CALSS',
      'GSO'
    )
  ),
  program text not null,
  year_level text not null check (
    year_level in ('1st Year', '2nd Year', '3rd Year', '4th Year', 'Graduate')
  ),
  password_salt text not null,
  password_hash text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.student_accounts is 'Category: Identity & Student Accounts — SPSU student profiles and credentials.';

create unique index if not exists idx_student_accounts_norm_email
  on public.student_accounts (normalized_email)
  where normalized_email <> '';

create unique index if not exists idx_student_accounts_norm_phone
  on public.student_accounts (normalized_phone)
  where normalized_phone <> '';

drop trigger if exists trg_student_accounts_updated_at on public.student_accounts;
create trigger trg_student_accounts_updated_at
  before update on public.student_accounts
  for each row execute function public.set_updated_at();

alter table public.student_accounts enable row level security;
-- No anon/authenticated policies: password hashes & salts are strictly server-only (service_role).

-- ============================================================================
-- CATEGORY 2: ACADEMIC ENROLLMENT
-- ============================================================================
create table if not exists public.student_enrollments (
  id uuid primary key default gen_random_uuid(),
  student_uid text not null references public.student_accounts(uid) on delete cascade,
  term_id text not null check (term_id in ('2026-1', '2026-2', '2025-S')),
  student_type text not null check (student_type in ('freshman', 'continuing')),
  current_step integer not null default 1 check (current_step between 1 and 7),
  max_reached_step integer not null default 1 check (max_reached_step between 1 and 7),
  enlisted_course_codes text[] not null default '{}',
  selected_scholarships text[] not null default array['unifast']::text[],
  payment_plan text not null default 'full' check (payment_plan in ('full', 'installment')),
  or_verified boolean not null default false,
  or_reference text not null default '',
  payment_method text not null default '',
  orientation_rsvp boolean not null default false,
  kit_claim_scheduled boolean not null default false,
  pickup_slot text not null default 'Aug 18, 2026 • 1:00 PM – 4:00 PM',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (student_uid, term_id)
);

comment on table public.student_enrollments is 'Category: Academic Enrollment — Per-term 7-step enrollment progress, courses, scholarships, and OR status.';

create index if not exists idx_student_enrollments_student_uid
  on public.student_enrollments (student_uid);

drop trigger if exists trg_student_enrollments_updated_at on public.student_enrollments;
create trigger trg_student_enrollments_updated_at
  before update on public.student_enrollments
  for each row execute function public.set_updated_at();

alter table public.student_enrollments enable row level security;

-- ============================================================================
-- CATEGORY 3: STUDENT SUPPORT & REGISTRAR
-- ============================================================================
create table if not exists public.registrar_tickets (
  id text primary key,
  student_uid text not null references public.student_accounts(uid) on delete cascade,
  subject text not null,
  category text not null,
  message text not null,
  status text not null default 'open' check (status in ('open', 'resolved')),
  display_time text not null default '',
  created_at timestamptz not null default now()
);

comment on table public.registrar_tickets is 'Category: Student Support & Registrar — Student registrar inquiries and ticket status.';

create index if not exists idx_registrar_tickets_student_created
  on public.registrar_tickets (student_uid, created_at desc);

alter table public.registrar_tickets enable row level security;

-- ============================================================================
-- CATEGORY 4: ADMISSIONS & SCHEDULING
-- ============================================================================
create table if not exists public.admissions_banners (
  id text primary key default 'default',
  published boolean not null default true,
  headline text not null,
  summary text not null,
  published_at_label text not null default '',
  highlight_category text not null default 'all' check (highlight_category in ('all', 'exam', 'interview')),
  updated_at timestamptz not null default now()
);

comment on table public.admissions_banners is 'Category: Admissions & Scheduling — Public eligibility notification banner configuration.';

drop trigger if exists trg_admissions_banners_updated_at on public.admissions_banners;
create trigger trg_admissions_banners_updated_at
  before update on public.admissions_banners
  for each row execute function public.set_updated_at();

alter table public.admissions_banners enable row level security;

drop policy if exists "Public can read admissions banner" on public.admissions_banners;
create policy "Public can read admissions banner"
  on public.admissions_banners for select
  to anon, authenticated
  using (true);

create table if not exists public.admissions_slots (
  id text primary key,
  slot_type text not null check (slot_type in ('exam', 'interview')),
  slot_date date not null,
  time_slot text not null,
  campus text not null check (
    campus in (
      'Solcrest Main Campus',
      'Bayshore Campus',
      'Highland Campus',
      'Eastview Campus'
    )
  ),
  venue text not null,
  college_code text not null check (
    college_code in (
      'ALL',
      'CICTE',
      'CAAS',
      'CBM',
      'COED',
      'CHAS',
      'CCJE',
      'CFNS',
      'CALSS',
      'GSO'
    )
  ),
  capacity integer not null check (capacity between 1 and 500),
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.admissions_slots is 'Category: Admissions & Scheduling — Entrance exam and admission interview schedule slots.';

create index if not exists idx_admissions_slots_type_date
  on public.admissions_slots (slot_type, slot_date);

drop trigger if exists trg_admissions_slots_updated_at on public.admissions_slots;
create trigger trg_admissions_slots_updated_at
  before update on public.admissions_slots
  for each row execute function public.set_updated_at();

alter table public.admissions_slots enable row level security;

drop policy if exists "Public can read admissions slots" on public.admissions_slots;
create policy "Public can read admissions slots"
  on public.admissions_slots for select
  to anon, authenticated
  using (true);

create table if not exists public.admissions_applicants (
  id text primary key,
  first_name text not null,
  middle_name text not null default '',
  last_name text not null,
  suffix text not null default '',
  full_name text not null,
  reference_no text not null unique,
  campus text not null check (
    campus in (
      'Solcrest Main Campus',
      'Bayshore Campus',
      'Highland Campus',
      'Eastview Campus'
    )
  ),
  college_code text not null check (
    college_code in (
      'CICTE',
      'CAAS',
      'CBM',
      'COED',
      'CHAS',
      'CCJE',
      'CFNS',
      'CALSS',
      'GSO'
    )
  ),
  program text not null,
  eligibility text not null check (eligibility in ('exam', 'interview', 'both')),
  assigned_exam_slot_id text null references public.admissions_slots(id) on delete set null,
  assigned_interview_slot_id text null references public.admissions_slots(id) on delete set null,
  status text not null default 'published' check (status in ('published', 'draft')),
  remarks text not null default '',
  updated_label text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.admissions_applicants is 'Category: Admissions & Scheduling — Eligible applicants roster and slot assignments.';

create index if not exists idx_admissions_applicants_exam_slot
  on public.admissions_applicants (assigned_exam_slot_id);

create index if not exists idx_admissions_applicants_interview_slot
  on public.admissions_applicants (assigned_interview_slot_id);

create index if not exists idx_admissions_applicants_status
  on public.admissions_applicants (status);

drop trigger if exists trg_admissions_applicants_updated_at on public.admissions_applicants;
create trigger trg_admissions_applicants_updated_at
  before update on public.admissions_applicants
  for each row execute function public.set_updated_at();

alter table public.admissions_applicants enable row level security;

drop policy if exists "Public can read published applicants" on public.admissions_applicants;
create policy "Public can read published applicants"
  on public.admissions_applicants for select
  to anon, authenticated
  using (status = 'published');

-- ============================================================================
-- CATEGORY 5: PORTAL CMS
-- ============================================================================
create table if not exists public.portal_cms_settings (
  id text primary key default 'landing',
  config jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

comment on table public.portal_cms_settings is 'Category: Portal CMS — Landing page CMS configuration JSON.';

drop trigger if exists trg_portal_cms_settings_updated_at on public.portal_cms_settings;
create trigger trg_portal_cms_settings_updated_at
  before update on public.portal_cms_settings
  for each row execute function public.set_updated_at();

alter table public.portal_cms_settings enable row level security;

drop policy if exists "Public can read portal CMS settings" on public.portal_cms_settings;
create policy "Public can read portal CMS settings"
  on public.portal_cms_settings for select
  to anon, authenticated
  using (true);
