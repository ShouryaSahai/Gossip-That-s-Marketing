-- jammie duel Supabase Postgres schema (PRD section 6)
-- Owner: Sujay (feat/api)
-- Run in Supabase SQL editor. Server-side service role only for writes.

create extension if not exists pgcrypto;

create table if not exists duels (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  admin_token text not null unique,
  category text not null,
  option_a text not null check (char_length(option_a) <= 140),
  option_b text not null check (char_length(option_b) <= 140),
  option_c text check (option_c is null or char_length(option_c) <= 140),
  vote_count integer not null default 0,
  ai_summary jsonb,
  ai_summary_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists guests (
  id uuid primary key default gen_random_uuid(),
  nickname text not null,
  code text not null unique,
  points integer not null default 0,
  referred_by text,
  created_at timestamptz not null default now()
);

create table if not exists votes (
  id uuid primary key default gen_random_uuid(),
  duel_id uuid not null references duels(id) on delete cascade,
  guest_id uuid not null references guests(id) on delete cascade,
  choice text not null check (choice in ('a', 'b', 'c')),
  chip text not null check (
    chip in ('clearer', 'funnier', 'bolder', 'more trustworthy', 'fresher', 'simpler')
  ),
  reason text not null,
  reason_status text not null default 'approved' check (
    reason_status in ('approved', 'rejected', 'flagged')
  ),
  referral_code_used text,
  created_at timestamptz not null default now(),
  unique (duel_id, guest_id)
);

create index if not exists idx_votes_duel_status on votes (duel_id, reason_status);

-- P1: Optional 12-word rewrites & maker adopt
create table if not exists rewrites (
  id uuid primary key default gen_random_uuid(),
  duel_id uuid not null references duels(id) on delete cascade,
  guest_id uuid not null references guests(id) on delete cascade,
  text text not null,
  status text not null default 'approved' check (status in ('approved', 'rejected', 'flagged')),
  adopted boolean not null default false,
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_rewrites_duel_status on rewrites (duel_id, status, hidden);

-- P1: Points & referral ledger
create table if not exists points_ledger (
  id uuid primary key default gen_random_uuid(),
  guest_id uuid not null references guests(id) on delete cascade,
  delta integer not null,
  reason text not null,
  ref_id text,
  available_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists idx_points_ledger_guest on points_ledger (guest_id, created_at desc);

-- Lock down direct client access; backend routes use SUPABASE_SERVICE_ROLE_KEY
alter table duels enable row level security;
alter table guests enable row level security;
alter table votes enable row level security;
alter table rewrites enable row level security;
alter table points_ledger enable row level security;
