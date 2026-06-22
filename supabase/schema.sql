-- RELT Feedback — Supabase schema, RLS, and triggers.
-- Run this in the Supabase SQL editor (Dashboard → SQL → New query).
-- Idempotent: safe to re-run.

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- Enums
-- ----------------------------------------------------------------------------
do $$ begin
  create type user_role as enum ('contributor', 'reviewer', 'admin');
exception when duplicate_object then null; end $$;

do $$ begin
  create type proposal_kind as enum ('edit', 'alternate', 'context', 'note');
exception when duplicate_object then null; end $$;

do $$ begin
  create type proposal_status as enum ('open', 'accepted', 'rejected', 'merged');
exception when duplicate_object then null; end $$;

do $$ begin
  create type note_type as enum (
    'lexical','variant','crossref','cultural','idiom','literary','theological'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type source_field as enum ('m','l','g');
exception when duplicate_object then null; end $$;

do $$ begin
  create type review_action_type as enum ('accepted','rejected','merged');
exception when duplicate_object then null; end $$;

-- ----------------------------------------------------------------------------
-- Tables
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  role user_role not null default 'contributor',
  created_at timestamptz not null default now()
);

create table if not exists public.proposals (
  id uuid primary key default gen_random_uuid(),
  verse_id text not null,
  token_index int,
  kind proposal_kind not null,
  proposed_text text,
  note_type note_type,
  note_body text,
  rationale text,
  status proposal_status not null default 'open',
  created_by uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists proposals_verse_id_idx on public.proposals(verse_id);
create index if not exists proposals_status_idx on public.proposals(status);
create index if not exists proposals_created_by_idx on public.proposals(created_by);

create table if not exists public.interlinear_corrections (
  id uuid primary key default gen_random_uuid(),
  verse_id text not null,
  token_index int not null,
  field source_field not null,
  current_value text not null,
  proposed_value text not null,
  rationale text,
  status proposal_status not null default 'open',
  created_by uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);

create index if not exists ic_verse_id_idx on public.interlinear_corrections(verse_id);
create index if not exists ic_status_idx on public.interlinear_corrections(status);

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  proposal_id uuid not null references public.proposals(id) on delete cascade,
  body text not null,
  created_by uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);

create index if not exists comments_proposal_id_idx on public.comments(proposal_id);

create table if not exists public.review_actions (
  id uuid primary key default gen_random_uuid(),
  proposal_id uuid not null references public.proposals(id) on delete cascade,
  action review_action_type not null,
  note text,
  performed_by uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);

create index if not exists review_actions_proposal_id_idx on public.review_actions(proposal_id);

-- ----------------------------------------------------------------------------
-- Auto-create profile on signup
-- ----------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name',
                           new.raw_user_meta_data->>'name',
                           split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ----------------------------------------------------------------------------
-- Helper: is the current user a reviewer/admin?
-- ----------------------------------------------------------------------------
create or replace function public.is_reviewer()
returns boolean
language sql
stable
security definer set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('reviewer','admin')
  );
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- ----------------------------------------------------------------------------
-- Auto-update proposals.updated_at and status on review action
-- ----------------------------------------------------------------------------
create or replace function public.apply_review_action()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  update public.proposals
    set status = new.action::proposal_status,
        updated_at = now()
    where id = new.proposal_id;
  return new;
end;
$$;

drop trigger if exists on_review_action_inserted on public.review_actions;
create trigger on_review_action_inserted
  after insert on public.review_actions
  for each row execute function public.apply_review_action();

-- ----------------------------------------------------------------------------
-- Row Level Security
-- ----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.proposals enable row level security;
alter table public.interlinear_corrections enable row level security;
alter table public.comments enable row level security;
alter table public.review_actions enable row level security;

-- profiles: read all (signed-in); update own; role changes admin-only.
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles
  for select to authenticated using (true);

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists profiles_role_admin on public.profiles;
create policy profiles_role_admin on public.profiles
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- proposals: read all signed-in; insert own; update/delete own OR reviewer.
drop policy if exists proposals_select on public.proposals;
create policy proposals_select on public.proposals
  for select to authenticated using (true);

drop policy if exists proposals_insert_own on public.proposals;
create policy proposals_insert_own on public.proposals
  for insert to authenticated with check (created_by = auth.uid());

drop policy if exists proposals_update_own on public.proposals;
create policy proposals_update_own on public.proposals
  for update to authenticated using (created_by = auth.uid()) with check (created_by = auth.uid());

drop policy if exists proposals_update_reviewer on public.proposals;
create policy proposals_update_reviewer on public.proposals
  for update to authenticated using (public.is_reviewer()) with check (public.is_reviewer());

drop policy if exists proposals_delete_own on public.proposals;
create policy proposals_delete_own on public.proposals
  for delete to authenticated using (created_by = auth.uid());

-- interlinear_corrections: same pattern.
drop policy if exists ic_select on public.interlinear_corrections;
create policy ic_select on public.interlinear_corrections
  for select to authenticated using (true);

drop policy if exists ic_insert_own on public.interlinear_corrections;
create policy ic_insert_own on public.interlinear_corrections
  for insert to authenticated with check (created_by = auth.uid());

drop policy if exists ic_update_own on public.interlinear_corrections;
create policy ic_update_own on public.interlinear_corrections
  for update to authenticated using (created_by = auth.uid()) with check (created_by = auth.uid());

drop policy if exists ic_update_reviewer on public.interlinear_corrections;
create policy ic_update_reviewer on public.interlinear_corrections
  for update to authenticated using (public.is_reviewer()) with check (public.is_reviewer());

drop policy if exists ic_delete_own on public.interlinear_corrections;
create policy ic_delete_own on public.interlinear_corrections
  for delete to authenticated using (created_by = auth.uid());

-- comments: read all signed-in; insert own; delete own or reviewer.
drop policy if exists comments_select on public.comments;
create policy comments_select on public.comments
  for select to authenticated using (true);

drop policy if exists comments_insert_own on public.comments;
create policy comments_insert_own on public.comments
  for insert to authenticated with check (created_by = auth.uid());

drop policy if exists comments_delete_own on public.comments;
create policy comments_delete_own on public.comments
  for delete to authenticated using (created_by = auth.uid());

drop policy if exists comments_delete_reviewer on public.comments;
create policy comments_delete_reviewer on public.comments
  for delete to authenticated using (public.is_reviewer());

-- review_actions: read all signed-in; insert reviewer/admin only.
drop policy if exists review_actions_select on public.review_actions;
create policy review_actions_select on public.review_actions
  for select to authenticated using (true);

drop policy if exists review_actions_insert_reviewer on public.review_actions;
create policy review_actions_insert_reviewer on public.review_actions
  for insert to authenticated with check (public.is_reviewer());
