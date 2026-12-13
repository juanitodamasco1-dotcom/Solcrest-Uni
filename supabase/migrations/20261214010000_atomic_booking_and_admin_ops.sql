-- ============================================================================
-- Solcrest Public State University (SPSU) — Atomic Booking & Audit Migration
-- ============================================================================
-- Adds:
--   1. Category 6: Security & Audit (admin_audit_logs)
--   2. Search indexes on admissions_applicants (reference_no, full_name)
--   3. Atomic slot booking RPC (public.book_applicant_schedule_slot) with
--      row-level locking (FOR UPDATE) to prevent concurrent overbooking.
-- ============================================================================

-- ============================================================================
-- CATEGORY 6: SECURITY & AUDIT
-- ============================================================================
create table if not exists public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_email text not null,
  action text not null,
  target_type text not null default '',
  target_id text not null default '',
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

comment on table public.admin_audit_logs is 'Category: Security & Audit — Server-side audit trail for admin actions and bookings.';

create index if not exists idx_admin_audit_logs_created_at
  on public.admin_audit_logs (created_at desc);

alter table public.admin_audit_logs enable row level security;
-- Server-only (service_role); no anon/authenticated policies.

-- Additional lookup indexes for larger applicant rosters
create index if not exists idx_admissions_applicants_full_name
  on public.admissions_applicants (full_name);

-- Atomic slot booking function (locks the target slot row with FOR UPDATE)
create or replace function public.book_applicant_schedule_slot(
  p_applicant_id text,
  p_slot_id text
)
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_slot public.admissions_slots%rowtype;
  v_applicant public.admissions_applicants%rowtype;
  v_assigned_count integer;
  v_updated_label text;
begin
  select *
  into v_slot
  from public.admissions_slots
  where id = p_slot_id
  for update;

  if not found then
    raise exception 'Selected schedule slot does not exist.';
  end if;

  select *
  into v_applicant
  from public.admissions_applicants
  where id = p_applicant_id
  for update;

  if not found then
    raise exception 'Applicant record not found in published eligibility roster.';
  end if;

  if v_slot.slot_type = 'exam' and v_applicant.eligibility = 'interview' then
    raise exception 'This applicant is listed for Interview only.';
  end if;

  if v_slot.slot_type = 'interview' and v_applicant.eligibility = 'exam' then
    raise exception 'This applicant is listed for Entrance Exam only.';
  end if;

  if v_slot.slot_type = 'exam' then
    select count(*)
    into v_assigned_count
    from public.admissions_applicants
    where assigned_exam_slot_id = v_slot.id
      and id <> v_applicant.id;
  else
    select count(*)
    into v_assigned_count
    from public.admissions_applicants
    where assigned_interview_slot_id = v_slot.id
      and id <> v_applicant.id;
  end if;

  if v_assigned_count >= v_slot.capacity then
    raise exception 'This schedule slot is already at full capacity. Please choose another date.';
  end if;

  v_updated_label := to_char(now(), 'Mon FMDD, YYYY');

  update public.admissions_applicants
  set
    assigned_exam_slot_id = case
      when v_slot.slot_type = 'exam' then v_slot.id
      else assigned_exam_slot_id
    end,
    assigned_interview_slot_id = case
      when v_slot.slot_type = 'interview' then v_slot.id
      else assigned_interview_slot_id
    end,
    updated_label = v_updated_label
  where id = v_applicant.id
  returning * into v_applicant;

  return to_jsonb(v_applicant);
end;
$$;

revoke all on function public.book_applicant_schedule_slot(text, text) from public, anon, authenticated;
grant execute on function public.book_applicant_schedule_slot(text, text) to service_role;
