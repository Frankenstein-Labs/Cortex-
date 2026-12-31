-- Per-request AI usage log. Additive only: no existing table, column or policy is touched.
-- Rollback: drop table if exists public.ai_usage_events;

create table if not exists public.ai_usage_events (
  id uuid primary key default gen_random_uuid(),
  request_id text not null unique,
  user_id uuid not null references auth.users (id) on delete cascade,
  provider text not null,
  model text not null,
  prompt_tokens integer check (prompt_tokens is null or prompt_tokens >= 0),
  completion_tokens integer check (completion_tokens is null or completion_tokens >= 0),
  total_tokens integer check (total_tokens is null or total_tokens >= 0),
  -- Filled from verified provider tariffs only; never from an estimate.
  cost_usd numeric(12, 6) check (cost_usd is null or cost_usd >= 0),
  latency_ms integer check (latency_ms is null or latency_ms >= 0),
  status text not null default 'ok' check (status in ('ok', 'error', 'reconcile')),
  created_at timestamptz not null default now()
);

create index if not exists ai_usage_events_user_created_idx
  on public.ai_usage_events (user_id, created_at desc);

create index if not exists ai_usage_events_provider_created_idx
  on public.ai_usage_events (provider, created_at desc);

alter table public.ai_usage_events enable row level security;

-- Users read their own rows. No insert/update/delete policy: the service role
-- (server side only) is the sole writer, so a client cannot forge usage.
drop policy if exists "ai usage events: owner reads" on public.ai_usage_events;
create policy "ai usage events: owner reads"
  on public.ai_usage_events
  for select
  to authenticated
  using (auth.uid() = user_id);
