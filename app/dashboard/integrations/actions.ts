"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createAdminClient } from "@/utils/supabase/admin";
import { createClient } from "@/utils/supabase/server";
import { verifyToken, type Provider } from "@/lib/integrations";

const PATH = "/dashboard/integrations";

function back(path: string, org: string, query: string): never {
  const params = new URLSearchParams(query);
  if (org) params.set("org", org);
  redirect(`${path}?${params.toString()}`);
}

export async function connectIntegration(formData: FormData) {
  const org = String(formData.get("org") ?? "");
  const provider = String(formData.get("provider") ?? "") as Provider;
  const token = String(formData.get("token") ?? "").trim();
  const path = `${PATH}/${provider}`;

  if (!org) back(path, org, "error=org");
  if (provider !== "github" && provider !== "gitlab")
    back(PATH, org, "error=org");
  if (token.length < 20) back(path, org, "error=token");

  const verified = await verifyToken(provider, token);
  if (!verified.ok) {
    back(
      path,
      org,
      `error=verify&detail=${encodeURIComponent(verified.error)}`,
    );
  }

  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) back(path, org, "error=auth");

  const { data: row, error } = await supabase
    .from("integrations")
    .upsert(
      {
        org_id: org,
        provider,
        account_login: verified.account.login,
        account_name: verified.account.name,
        avatar_url: verified.account.avatarUrl,
        scopes: verified.account.scopes,
        connected_by: user.id,
        connected_at: new Date().toISOString(),
        last_verified_at: new Date().toISOString(),
      },
      { onConflict: "org_id,provider" },
    )
    .select("id")
    .single();

  if (error || !row) {
    back(
      path,
      org,
      `error=${error?.code === "42501" ? "forbidden" : "connect"}`,
    );
  }

  const admin = createAdminClient();
  const { error: secretError } = await admin.from("org_secrets").upsert(
    {
      org_id: org,
      kind: "integration",
      ref_id: row.id,
      value: token,
    },
    { onConflict: "kind,ref_id" },
  );
  if (secretError) {
    await supabase.from("integrations").delete().eq("id", row.id);
    back(path, org, "error=connect");
  }

  await supabase.rpc("record_audit", {
    _org: org,
    _action: "integration.connected",
    _target: provider,
  });

  revalidatePath(PATH);
  revalidatePath(path);
  back(path, org, "connected=1");
}

export async function disconnectIntegration(formData: FormData) {
  const org = String(formData.get("org") ?? "");
  const provider = String(formData.get("provider") ?? "");
  const id = String(formData.get("integration") ?? "");
  const path = `${PATH}/${provider}`;
  if (!org || !id) back(PATH, org, "error=org");

  const supabase = createClient();
  const { error } = await supabase.from("integrations").delete().eq("id", id);
  if (error) {
    back(
      path,
      org,
      `error=${error.code === "42501" ? "forbidden" : "disconnect"}`,
    );
  }

  await createAdminClient()
    .from("org_secrets")
    .delete()
    .eq("kind", "integration")
    .eq("ref_id", id);

  await supabase.rpc("record_audit", {
    _org: org,
    _action: "integration.disconnected",
    _target: provider,
  });

  revalidatePath(PATH);
  revalidatePath(path);
  back(path, org, "disconnected=1");
}
