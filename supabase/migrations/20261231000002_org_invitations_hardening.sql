-- Organization invitations, privilege-escalation guards and log integrity.
--
-- Invitation tokens are generated with 256 bits of entropy, only their SHA-256
-- hash is stored, and every write goes through a SECURITY DEFINER function that
-- re-checks the caller's role. Direct INSERT/UPDATE/DELETE on org_members and
-- org_invitations is not granted to clients.

-- ---------------------------------------------------------------------------
-- Role ranking, used by every guard below.
-- ---------------------------------------------------------------------------
create or replace function public.org_role_rank(_role public.org_role)
returns integer
language sql
immutable
as $$
  select case _role
    when 'owner' then 4
    when 'admin' then 3
    when 'developer' then 2
    else 1
  end;
$$;

-- ---------------------------------------------------------------------------
-- Invitations
-- ---------------------------------------------------------------------------
create table if not exists public.org_invitations (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  email text not null check (
    char_length(email) between 3 and 320 and position('@' in email) > 1
  ),
  role public.org_role not null default 'developer',
  token_hash text not null unique,
  invited_by uuid not null references auth.users(id) on delete cascade,
  expires_at timestamptz not null default now() + interval '7 days',
  accepted_at timestamptz,
  accepted_by uuid references auth.users(id) on delete set null,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

-- At most one live invitation per address and organization.
create unique index if not exists org_invitations_pending_idx
  on public.org_invitations (org_id, lower(email))
  where accepted_at is null and revoked_at is null;

create index if not exists org_invitations_email_idx
  on public.org_invitations (lower(email));

alter table public.org_invitations enable row level security;

drop policy if exists org_invitations_select_admin on public.org_invitations;
create policy org_invitations_select_admin on public.org_invitations
  for select using (
    public.has_org_role(org_id, array['owner', 'admin']::public.org_role[])
  );

-- ---------------------------------------------------------------------------
-- Invitation RPCs
-- ---------------------------------------------------------------------------
create or replace function public.create_org_invitation(
  _org uuid,
  _email text,
  _role public.org_role default 'developer'
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  caller_role public.org_role;
  clean_email text := lower(trim(_email));
  raw_token text;
  invitation public.org_invitations;
  existing_member uuid;
begin
  if auth.uid() is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  select m.role into caller_role
    from public.org_members m
   where m.org_id = _org and m.user_id = auth.uid();

  if caller_role is null then
    raise exception 'not a member of this organization' using errcode = '42501';
  end if;
  if public.org_role_rank(caller_role) < 3 then
    raise exception 'only owners and admins can invite' using errcode = '42501';
  end if;
  if public.org_role_rank(_role) > public.org_role_rank(caller_role) then
    raise exception 'you cannot invite someone with a role above your own'
      using errcode = '42501';
  end if;
  if _role = 'owner' and caller_role <> 'owner' then
    raise exception 'only an owner can invite another owner' using errcode = '42501';
  end if;
  if position('@' in clean_email) < 2 then
    raise exception 'invalid email address' using errcode = '22023';
  end if;

  select u.id into existing_member
    from auth.users u
   where lower(u.email) = clean_email
   limit 1;

  if existing_member is not null and exists (
    select 1 from public.org_members m
     where m.org_id = _org and m.user_id = existing_member
  ) then
    raise exception 'this person is already a member' using errcode = '23505';
  end if;

  if exists (
    select 1 from public.org_invitations i
     where i.org_id = _org
       and lower(i.email) = clean_email
       and i.accepted_at is null
       and i.revoked_at is null
  ) then
    raise exception 'an invitation is already pending for this address'
      using errcode = '23505';
  end if;

  raw_token := encode(extensions.gen_random_bytes(32), 'hex');

  insert into public.org_invitations (org_id, email, role, token_hash, invited_by)
  values (
    _org,
    clean_email,
    _role,
    encode(extensions.digest(raw_token, 'sha256'), 'hex'),
    auth.uid()
  )
  returning * into invitation;

  insert into public.audit_log (org_id, actor_id, action, target, metadata)
  values (
    _org,
    auth.uid(),
    'invitation.created',
    invitation.id::text,
    jsonb_build_object('email', clean_email, 'role', _role)
  );

  return jsonb_build_object(
    'id', invitation.id,
    'email', invitation.email,
    'role', invitation.role,
    'expires_at', invitation.expires_at,
    'token', raw_token
  );
end;
$$;

create or replace function public.list_org_invitations(_org uuid)
returns table (
  id uuid,
  email text,
  role public.org_role,
  invited_by uuid,
  expires_at timestamptz,
  accepted_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select i.id, i.email, i.role, i.invited_by, i.expires_at, i.accepted_at,
         i.revoked_at, i.created_at
    from public.org_invitations i
   where i.org_id = _org
     and public.has_org_role(_org, array['owner', 'admin']::public.org_role[])
   order by i.created_at desc;
$$;

create or replace function public.revoke_org_invitation(_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  target_org uuid;
begin
  select org_id into target_org from public.org_invitations where id = _id;
  if target_org is null then
    raise exception 'invitation not found' using errcode = '22023';
  end if;
  if not public.has_org_role(target_org, array['owner', 'admin']::public.org_role[]) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  update public.org_invitations
     set revoked_at = now()
   where id = _id and accepted_at is null and revoked_at is null;

  insert into public.audit_log (org_id, actor_id, action, target)
  values (target_org, auth.uid(), 'invitation.revoked', _id::text);
end;
$$;

create or replace function public.accept_org_invitation(_token text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  invitation public.org_invitations;
  caller_email text;
  target_org public.organizations;
begin
  if auth.uid() is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  caller_email := lower(coalesce(auth.jwt() ->> 'email', ''));

  select * into invitation
    from public.org_invitations
   where token_hash = encode(extensions.digest(coalesce(_token, ''), 'sha256'), 'hex')
   limit 1;

  if invitation.id is null then
    raise exception 'invalid invitation' using errcode = '22023';
  end if;
  if invitation.revoked_at is not null then
    raise exception 'this invitation was revoked' using errcode = '22023';
  end if;
  if invitation.accepted_at is not null then
    raise exception 'this invitation was already used' using errcode = '22023';
  end if;
  if invitation.expires_at < now() then
    raise exception 'this invitation has expired' using errcode = '22023';
  end if;
  if lower(invitation.email) <> caller_email then
    raise exception 'this invitation was sent to another address'
      using errcode = '42501';
  end if;

  insert into public.org_members (org_id, user_id, role)
  values (invitation.org_id, auth.uid(), invitation.role)
  on conflict (org_id, user_id) do nothing;

  update public.org_invitations
     set accepted_at = now(), accepted_by = auth.uid()
   where id = invitation.id;

  insert into public.audit_log (org_id, actor_id, action, target, metadata)
  values (
    invitation.org_id,
    auth.uid(),
    'invitation.accepted',
    invitation.id::text,
    jsonb_build_object('role', invitation.role)
  );

  select * into target_org from public.organizations where id = invitation.org_id;

  return jsonb_build_object(
    'org_id', target_org.id,
    'org_name', target_org.name,
    'slug', target_org.slug,
    'role', invitation.role
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- Membership RPCs, with the escalation rules the old policy lacked: an admin
-- could previously promote itself to owner or delete the owner row.
-- ---------------------------------------------------------------------------
create or replace function public.update_org_member_role(
  _org uuid,
  _user uuid,
  _role public.org_role
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  caller_role public.org_role;
  target_role public.org_role;
  owner_count integer;
begin
  select role into caller_role
    from public.org_members where org_id = _org and user_id = auth.uid();
  if caller_role is null or public.org_role_rank(caller_role) < 3 then
    raise exception 'only owners and admins can change roles' using errcode = '42501';
  end if;

  select role into target_role
    from public.org_members where org_id = _org and user_id = _user;
  if target_role is null then
    raise exception 'member not found' using errcode = '22023';
  end if;

  if public.org_role_rank(_role) > public.org_role_rank(caller_role) then
    raise exception 'you cannot grant a role above your own' using errcode = '42501';
  end if;
  if target_role = 'owner' and caller_role <> 'owner' then
    raise exception 'only an owner can change an owner' using errcode = '42501';
  end if;
  if _role = 'owner' and caller_role <> 'owner' then
    raise exception 'only an owner can promote an owner' using errcode = '42501';
  end if;

  if target_role = 'owner' and _role <> 'owner' then
    select count(*) into owner_count
      from public.org_members where org_id = _org and role = 'owner';
    if owner_count < 2 then
      raise exception 'an organization needs at least one owner' using errcode = '22023';
    end if;
  end if;

  update public.org_members set role = _role
   where org_id = _org and user_id = _user;

  insert into public.audit_log (org_id, actor_id, action, target, metadata)
  values (_org, auth.uid(), 'member.role_changed', _user::text,
          jsonb_build_object('from', target_role, 'to', _role));
end;
$$;

create or replace function public.remove_org_member(_org uuid, _user uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  caller_role public.org_role;
  target_role public.org_role;
  owner_count integer;
begin
  select role into caller_role
    from public.org_members where org_id = _org and user_id = auth.uid();
  if caller_role is null or public.org_role_rank(caller_role) < 3 then
    raise exception 'only owners and admins can remove members' using errcode = '42501';
  end if;

  select role into target_role
    from public.org_members where org_id = _org and user_id = _user;
  if target_role is null then
    return;
  end if;

  if target_role = 'owner' then
    if caller_role <> 'owner' then
      raise exception 'only an owner can remove an owner' using errcode = '42501';
    end if;
    select count(*) into owner_count
      from public.org_members where org_id = _org and role = 'owner';
    if owner_count < 2 then
      raise exception 'an organization needs at least one owner' using errcode = '22023';
    end if;
  end if;

  delete from public.org_members where org_id = _org and user_id = _user;

  insert into public.audit_log (org_id, actor_id, action, target, metadata)
  values (_org, auth.uid(), 'member.removed', _user::text,
          jsonb_build_object('role', target_role));
end;
$$;

-- Defence in depth: even a direct SQL write cannot orphan an organization.
create or replace function public.org_members_guard()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (tg_op = 'DELETE' and old.role = 'owner')
     or (tg_op = 'UPDATE' and old.role = 'owner' and new.role <> 'owner') then
    -- Deleting the organization cascades to its members; that is allowed.
    if not exists (select 1 from public.organizations o where o.id = old.org_id) then
      return coalesce(new, old);
    end if;
    if not exists (
      select 1 from public.org_members
       where org_id = old.org_id and role = 'owner' and user_id <> old.user_id
    ) then
      raise exception 'an organization needs at least one owner' using errcode = '22023';
    end if;
  end if;
  return coalesce(new, old);
end;
$$;

drop trigger if exists org_members_guard on public.org_members;
create trigger org_members_guard
  before update or delete on public.org_members
  for each row execute function public.org_members_guard();

-- Membership writes only through the RPCs above.
drop policy if exists org_members_write_admin on public.org_members;

-- ---------------------------------------------------------------------------
-- Log integrity: request_logs and audit_log are written by the server with the
-- service role. A client must never be able to forge or edit its own logs.
-- ---------------------------------------------------------------------------
drop policy if exists request_logs_write_developer on public.request_logs;
drop policy if exists audit_log_write_developer on public.audit_log;

-- ---------------------------------------------------------------------------
-- Tables the application already writes to but no migration created.
-- ---------------------------------------------------------------------------
create table if not exists public.subscriber_feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  project_description text,
  choice_reason text,
  created_at timestamptz not null default now()
);
alter table public.subscriber_feedback enable row level security;
drop policy if exists subscriber_feedback_insert_own on public.subscriber_feedback;
create policy subscriber_feedback_insert_own on public.subscriber_feedback
  for insert to authenticated with check (user_id = auth.uid());
drop policy if exists subscriber_feedback_select_own on public.subscriber_feedback;
create policy subscriber_feedback_select_own on public.subscriber_feedback
  for select using (user_id = auth.uid());

create table if not exists public.beta_tester_applications (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  discord text,
  os text,
  experience text,
  created_at timestamptz not null default now()
);
alter table public.beta_tester_applications enable row level security;
drop policy if exists beta_tester_applications_insert_public on public.beta_tester_applications;
create policy beta_tester_applications_insert_public on public.beta_tester_applications
  for insert to anon, authenticated with check (true);

-- The feedback form is open to signed-in and anonymous visitors.
drop policy if exists feedback_insert_own on public.feedback;
create policy feedback_insert_own on public.feedback
  for insert to anon, authenticated
  with check (user_id is null or user_id = auth.uid());
drop policy if exists feedback_select_own on public.feedback;
create policy feedback_select_own on public.feedback
  for select using (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- Execute grants: definer functions are for signed-in users only.
-- ---------------------------------------------------------------------------
revoke all on function public.create_organization(text, text) from public, anon;
grant execute on function public.create_organization(text, text) to authenticated;

-- RLS policies call this for anonymous requests too; it returns false there.
grant execute on function public.has_org_role(uuid, public.org_role[]) to anon, authenticated;

grant execute on function public.org_role_rank(public.org_role) to authenticated;

revoke all on function public.create_org_invitation(uuid, text, public.org_role) from public, anon;
grant execute on function public.create_org_invitation(uuid, text, public.org_role) to authenticated;

revoke all on function public.list_org_invitations(uuid) from public, anon;
grant execute on function public.list_org_invitations(uuid) to authenticated;

revoke all on function public.revoke_org_invitation(uuid) from public, anon;
grant execute on function public.revoke_org_invitation(uuid) to authenticated;

revoke all on function public.accept_org_invitation(text) from public, anon;
grant execute on function public.accept_org_invitation(text) to authenticated;

revoke all on function public.update_org_member_role(uuid, uuid, public.org_role) from public, anon;
grant execute on function public.update_org_member_role(uuid, uuid, public.org_role) to authenticated;

revoke all on function public.remove_org_member(uuid, uuid) from public, anon;
grant execute on function public.remove_org_member(uuid, uuid) to authenticated;
