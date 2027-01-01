-- Webhooks, provider integrations, model providers and server-only secrets.
--
-- Secrets (webhook signing keys, provider tokens, model API keys) live in
-- org_secrets, which has RLS enabled and no policy at all: only the service role
-- can read it. Everything the browser may see is in the tables below.


-- ---------------------------------------------------------------------------
-- Server-only secret store
-- ---------------------------------------------------------------------------
create table if not exists public.org_secrets (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  kind text not null check (kind in ('webhook', 'integration', 'model_provider', 'environment')),
  ref_id uuid not null,
  value text not null,
  created_at timestamptz not null default now(),
  unique (kind, ref_id)
);

alter table public.org_secrets enable row level security;
-- No policy on purpose: the service role bypasses RLS, clients get nothing.


-- ---------------------------------------------------------------------------
-- Webhooks
-- ---------------------------------------------------------------------------
create table if not exists public.webhooks (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  url text not null check (url ~* '^https://'),
  description text,
  events text[] not null default array['member.joined', 'invitation.created', 'project.created'],
  enabled boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  last_delivery_at timestamptz,
  last_status integer,
  last_error text
);

create index if not exists webhooks_org_idx on public.webhooks (org_id, created_at desc);

alter table public.webhooks enable row level security;

drop policy if exists webhooks_select_member on public.webhooks;
create policy webhooks_select_member on public.webhooks
  for select using (public.has_org_role(org_id));

drop policy if exists webhooks_write_admin on public.webhooks;
create policy webhooks_write_admin on public.webhooks
  for all using (public.has_org_role(org_id, array['owner', 'admin']::public.org_role[]))
  with check (public.has_org_role(org_id, array['owner', 'admin']::public.org_role[]));


create table if not exists public.webhook_deliveries (
  id bigserial primary key,
  webhook_id uuid not null references public.webhooks(id) on delete cascade,
  org_id uuid not null references public.organizations(id) on delete cascade,
  event text not null,
  status_code integer,
  ok boolean not null default false,
  duration_ms integer,
  error text,
  created_at timestamptz not null default now()
);

create index if not exists webhook_deliveries_webhook_idx
  on public.webhook_deliveries (webhook_id, created_at desc);

alter table public.webhook_deliveries enable row level security;

-- Read for members, written by the server only: a client must not be able to
-- invent a successful delivery.
drop policy if exists webhook_deliveries_select_member on public.webhook_deliveries;
create policy webhook_deliveries_select_member on public.webhook_deliveries
  for select using (public.has_org_role(org_id));


-- ---------------------------------------------------------------------------
-- Provider integrations (GitHub, GitLab)
-- ---------------------------------------------------------------------------
create table if not exists public.integrations (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  provider text not null check (provider in ('github', 'gitlab')),
  account_login text not null,
  account_name text,
  avatar_url text,
  scopes text[] not null default '{}',
  connected_by uuid references auth.users(id) on delete set null,
  connected_at timestamptz not null default now(),
  last_verified_at timestamptz,
  unique (org_id, provider)
);

alter table public.integrations enable row level security;

drop policy if exists integrations_select_member on public.integrations;
create policy integrations_select_member on public.integrations
  for select using (public.has_org_role(org_id));

drop policy if exists integrations_write_admin on public.integrations;
create policy integrations_write_admin on public.integrations
  for all using (public.has_org_role(org_id, array['owner', 'admin']::public.org_role[]))
  with check (public.has_org_role(org_id, array['owner', 'admin']::public.org_role[]));


-- ---------------------------------------------------------------------------
-- Model providers already exist; they only need the same read/write shape.
-- ---------------------------------------------------------------------------
drop policy if exists model_providers_select_member on public.model_providers;
create policy model_providers_select_member on public.model_providers
  for select using (public.has_org_role(org_id));

drop policy if exists model_providers_write_admin on public.model_providers;
create policy model_providers_write_admin on public.model_providers
  for all using (public.has_org_role(org_id, array['owner', 'admin']::public.org_role[]))
  with check (public.has_org_role(org_id, array['owner', 'admin']::public.org_role[]));


-- ---------------------------------------------------------------------------
-- Audit helper: the RPCs write audit rows themselves, but actions that go
-- through PostgREST need a callable, guarded entry point.
-- ---------------------------------------------------------------------------
create or replace function public.record_audit(
  _org uuid,
  _action text,
  _target text default null,
  _metadata jsonb default '{}'::jsonb
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.has_org_role(_org, array['owner', 'admin', 'developer']::public.org_role[]) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  insert into public.audit_log (org_id, actor_id, action, target, metadata)
  values (_org, auth.uid(), _action, _target, _metadata);
end;
$$;

revoke all on function public.record_audit(uuid, text, text, jsonb) from public, anon;
grant execute on function public.record_audit(uuid, text, text, jsonb) to authenticated;
