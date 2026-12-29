import { createClient } from "@/utils/supabase/server";

export type OrgRole = "owner" | "admin" | "developer" | "viewer";

export type Organization = {
  id: string;
  name: string;
  slug: string;
  created_at: string;
};

export type OrgMembership = {
  organization: Organization;
  role: OrgRole;
};

export type SchemaState = "ready" | "missing" | "unavailable";

const MISSING_SCHEMA_CODES = new Set(["42P01", "PGRST205", "PGRST204"]);

/** True when PostgREST reports that the table or function does not exist yet. */
export function isMissingSchema(
  error: { code?: string; message?: string } | null,
) {
  if (!error) return false;
  if (error.code && MISSING_SCHEMA_CODES.has(error.code)) return true;
  return /does not exist|Could not find the table|schema cache/i.test(
    error.message ?? "",
  );
}

export async function getOrganizations(): Promise<{
  state: SchemaState;
  memberships: OrgMembership[];
  message?: string;
}> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("org_members")
    .select("role, organization:organizations(id, name, slug, created_at)")
    .order("created_at", { ascending: true });

  if (error) {
    if (isMissingSchema(error)) return { state: "missing", memberships: [] };
    // Unreachable database, paused project or network failure: surface it
    // instead of rendering an empty list that would read as "no data".
    return { state: "unavailable", memberships: [], message: error.message };
  }

  const memberships = (data ?? [])
    .filter((row) => row.organization)
    .map((row) => ({
      // PostgREST types the embedded relation as an array or object depending
      // on the inferred cardinality; normalise both shapes.
      organization: (Array.isArray(row.organization)
        ? row.organization[0]
        : row.organization) as Organization,
      role: row.role as OrgRole,
    }));

  return { state: "ready", memberships };
}

export const ORG_ROLES: OrgRole[] = ["owner", "admin", "developer", "viewer"];

export const ROLE_LABEL: Record<OrgRole, string> = {
  owner: "Owner",
  admin: "Admin",
  developer: "Developer",
  viewer: "Viewer",
};
