-- Members of an organization can see who else is in it, but profiles is
-- self-only under RLS. This definer function is the single, audited way to
-- expose the directory, and it refuses callers who are not members.

create or replace function public.list_org_members(_org uuid)
returns table (
  user_id uuid,
  email text,
  full_name text,
  role public.org_role,
  joined_at timestamptz
)
language sql
stable
security definer
set search_path = public, auth
as $$
  select m.user_id, u.email::text, p.full_name, m.role, m.created_at
  from public.org_members m
  join auth.users u on u.id = m.user_id
  left join public.profiles p on p.id = m.user_id
  where m.org_id = _org
    and public.has_org_role(_org)
  order by m.created_at asc;
$$;

revoke all on function public.list_org_members(uuid) from public;
grant execute on function public.list_org_members(uuid) to authenticated;
