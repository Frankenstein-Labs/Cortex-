-- Policy invariants the hardening migration must always leave behind.
--
-- Run after any migration work:
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/tests/policy_invariants.sql
--
-- It raises instead of returning rows, so it can gate a deploy. Re-running an
-- older migration alone (20261229000001 still creates org_members_write_admin)
-- silently reopens the escalation hole; this script is what catches that.


do $$
declare
  offenders text;
begin
  -- Membership and log tables are written by SECURITY DEFINER functions or by
  -- the service role only: no client INSERT/UPDATE/DELETE policy may exist.
  select string_agg(format('%s.%s', tablename, policyname), ', ')
    into offenders
    from pg_policies
   where schemaname = 'public'
     and tablename in ('org_members', 'org_invitations', 'request_logs', 'audit_log')
     and cmd in ('INSERT', 'UPDATE', 'DELETE', 'ALL');

  if offenders is not null then
    raise exception 'client write policies must not exist on protected tables: %', offenders;
  end if;


  -- Anonymous visitors must be able to evaluate RLS, or every policy errors
  -- instead of returning an empty list.
  if not has_function_privilege('anon', 'public.has_org_role(uuid, public.org_role[])', 'execute') then
    raise exception 'anon must be able to execute has_org_role()';
  end if;


  -- Anonymous visitors must not be able to create organizations.
  if has_function_privilege('anon', 'public.create_organization(text, text)', 'execute') then
    raise exception 'anon must not execute create_organization()';
  end if;


  if not has_function_privilege('authenticated', 'public.accept_org_invitation(text)', 'execute') then
    raise exception 'authenticated must be able to execute accept_org_invitation()';
  end if;

  raise notice 'policy invariants OK';
end;
$$;
