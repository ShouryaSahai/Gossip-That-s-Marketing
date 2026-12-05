-- run once in the supabase sql editor, after schema.sql.
-- adds the few columns and the one table that the api in src/lib/server needs.
alter table guests add column if not exists ip_hash text;
alter table duels add column if not exists ai_summary_count integer not null default 0;
alter table points_ledger add column if not exists duel_id uuid references duels(id) on delete cascade;
alter table points_ledger add column if not exists week text;
create index if not exists idx_points_ledger_duel_week on points_ledger (duel_id, week);

-- counts ai calls per day so DAILY_AI_CAP can switch to the keyword fallback
create table if not exists ai_usage (
  id uuid primary key default gen_random_uuid(),
  day text not null,
  kind text not null,
  created_at timestamptz not null default now()
);
create index if not exists idx_ai_usage_day on ai_usage (day);
alter table ai_usage enable row level security;
