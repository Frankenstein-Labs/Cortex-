-- Multi-tenant foundation: organizations own every resource below them.
-- Existing tables (profiles, subscriptions, usage, ...) stay user-scoped.
--
-- Superseded in part by 20261231000002_org_invitations_hardening.sql, which drops
-- org_members_write_admin and the log write policies. Re-running this file alone
-- recreates them, so always re-apply the hardening migration afterwards and check
-- supabase/tests/policy_invariants.sql.

do $$
begin
  if not exists (select 1 from pg_type t join pg_namespace n on n.oid = t.typnamespace
                  where n.nspname = 'public' and t.typname = 'org_role') then
    create type public.org_role as enum ('owner', 'admin', 'developer', 'viewer');
  end if;
  if not exists (select 1 from pg_type t join pg_namespace n on n.oid = t.typnamespace
                  where n.nspname = 'public' and t.typname = 'session_status') then
    create type public.session_status as enum ('queued', 'running', 'idle', 'stopped', 'failed');
  end if;
end;
$$;

create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 1 and 80),
  slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$'),
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.org_members (
  org_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.org_role not null default 'developer',
  created_at timestamptz not null default now(),
  primary key (org_id, user_id)
);

create table if not exists public.environments (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  image text not null default 'docker.all-hands.dev/all-hands-ai/runtime:latest',
  setup_command text,
  variables jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (org_id, name)
);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  slug text not null,
  repo_provider text check (repo_provider in ('github', 'gitlab')),
  repo_owner text,
  repo_name text,
  repo_default_branch text default 'main',
  environment_id uuid references public.environments(id) on delete set null,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (org_id, slug)
);

create table if not exists public.agent_sessions (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  project_id uuid references public.projects(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete restrict,
  runtime text not null default 'openhands',
  runtime_session_id text,
  title text,
  status public.session_status not null default 'queued',
  started_at timestamptz,
  ended_at timestamptz,
  cost_usd numeric(12, 6) not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.agent_tasks (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  session_id uuid references public.agent_sessions(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete restrict,
  prompt text not null,
  status public.session_status not null default 'queued',
  created_at timestamptz not null default now(),
  finished_at timestamptz
);

create table if not exists public.executions (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  session_id uuid references public.agent_sessions(id) on delete set null,
  status text not null,
  tokens_in integer not null default 0,
  tokens_out integer not null default 0,
  cost_usd numeric(12, 6) not null default 0,
  started_at timestamptz not null default now(),
  finished_at timestamptz
);

create table if not exists public.api_keys (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete restrict,
  name text not null,
  key_hash text not null unique,
  scopes text[] not null default '{}',
  last_used_at timestamptz,
  created_at timestamptz not null default now(),
  revoked_at timestamptz
);

create table if not exists public.mcp_servers (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  transport text not null check (transport in ('stdio', 'sse', 'http')),
  endpoint text,
  config jsonb not null default '{}'::jsonb,
  enabled boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.model_providers (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  provider text not null,
  label text not null,
  default_model text,
  config jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.audit_log (
  id bigserial primary key,
  org_id uuid not null references public.organizations(id) on delete cascade,
  actor_id uuid references auth.users(id) on delete set null,
  action text not null,
  target text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.request_logs (
  id bigserial primary key,
  org_id uuid not null references public.organizations(id) on delete cascade,
  api_key_id uuid references public.api_keys(id) on delete set null,
  route text not null,
  model text,
  status integer not null,
  latency_ms integer,
  tokens_in integer not null default 0,
  tokens_out integer not null default 0,
  cost_usd numeric(12, 6) not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists org_members_user_idx on public.org_members (user_id);
create index if not exists projects_org_idx on public.projects (org_id);
create index if not exists agent_sessions_org_idx on public.agent_sessions (org_id, created_at desc);
create index if not exists executions_org_idx on public.executions (org_id, started_at desc);
create index if not exists request_logs_org_idx on public.request_logs (org_id, created_at desc);

-- Membership check used by every policy. SECURITY DEFINER so the policy does
-- not recurse through org_members' own RLS.
create or replace function public.has_org_role(
  _org uuid,
  _roles public.org_role[] default null
) returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.org_members m
    where m.org_id = _org
      and m.user_id = auth.uid()
      and (_roles is null or m.role = any (_roles))
  );
$$;

-- Create the organization and its first owner in one transaction.
create or replace function public.create_organization(_name text, _slug text)
returns public.organizations
language plpgsql
security definer
set search_path = public
as $$
declare
  created public.organizations;
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;

  insert into public.organizations (name, slug, created_by)
  values (trim(_name), lower(trim(_slug)), auth.uid())
  returning * into created;

  insert into public.org_members (org_id, user_id, role)
  values (created.id, auth.uid(), 'owner');

  insert into public.audit_log (org_id, actor_id, action, target)
  values (created.id, auth.uid(), 'organization.created', created.id::text);

  return created;
end;
$$;

do $$
declare
  t text;
begin
  foreach t in array array[
    'organizations', 'org_members', 'environments', 'projects',
    'agent_sessions', 'agent_tasks', 'executions', 'api_keys',
    'mcp_servers', 'model_providers', 'audit_log', 'request_logs'
  ]
  loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end;
$$;

drop policy if exists organizations_select_member on public.organizations;
create policy organizations_select_member on public.organizations
  for select using (public.has_org_role(id));
drop policy if exists organizations_update_admin on public.organizations;
create policy organizations_update_admin on public.organizations
  for update using (public.has_org_role(id, array['owner','admin']::public.org_role[]));
drop policy if exists organizations_delete_owner on public.organizations;
create policy organizations_delete_owner on public.organizations
  for delete using (public.has_org_role(id, array['owner']::public.org_role[]));

drop policy if exists org_members_select_member on public.org_members;
create policy org_members_select_member on public.org_members
  for select using (public.has_org_role(org_id));
drop policy if exists org_members_write_admin on public.org_members;
create policy org_members_write_admin on public.org_members
  for all using (public.has_org_role(org_id, array['owner','admin']::public.org_role[]))
  with check (public.has_org_role(org_id, array['owner','admin']::public.org_role[]));

-- Every other table: read for members, write for developer and above.
do $$
declare
  t text;
begin
  foreach t in array array[
    'environments', 'projects', 'agent_sessions', 'agent_tasks',
    'executions', 'api_keys', 'mcp_servers', 'model_providers',
    'audit_log', 'request_logs'
  ]
  loop
    execute format('drop policy if exists %I on public.%I', t || '_select_member', t);
    execute format(
      'create policy %I on public.%I for select using (public.has_org_role(org_id))',
      t || '_select_member', t
    );
    execute format('drop policy if exists %I on public.%I', t || '_write_developer', t);
    execute format(
      'create policy %I on public.%I for all using (public.has_org_role(org_id, array[''owner'',''admin'',''developer'']::public.org_role[])) with check (public.has_org_role(org_id, array[''owner'',''admin'',''developer'']::public.org_role[]))',
      t || '_write_developer', t
    );
  end loop;
end;
$$;

drop trigger if exists organizations_set_updated_at on public.organizations;
create trigger organizations_set_updated_at before update on public.organizations
  for each row execute function public.set_updated_at();
drop trigger if exists projects_set_updated_at on public.projects;
create trigger projects_set_updated_at before update on public.projects
  for each row execute function public.set_updated_at();
