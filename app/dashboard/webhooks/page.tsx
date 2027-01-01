import Link from "next/link";
import { Webhook } from "lucide-react";
import PageHeader from "@/components/dashboard/page-header";
import SetupNotice from "@/components/dashboard/setup-notice";
import { createClient } from "@/utils/supabase/server";
import { resolveOrg } from "@/lib/auth/org";
import { WEBHOOK_EVENTS } from "@/lib/webhooks";
import {
  createWebhook,
  deleteWebhook,
  sendTestWebhook,
  toggleWebhook,
} from "./actions";

export const dynamic = "force-dynamic";

type WebhookRow = {
  id: string;
  url: string;
  description: string | null;
  events: string[];
  enabled: boolean;
  created_at: string;
  last_delivery_at: string | null;
  last_status: number | null;
  last_error: string | null;
};

type Delivery = {
  id: number;
  webhook_id: string;
  event: string;
  status_code: number | null;
  ok: boolean;
  duration_ms: number | null;
  error: string | null;
  created_at: string;
};

const ERRORS: Record<string, string> = {
  org: "No organization selected.",
  url: "The endpoint must be an https:// URL.",
  events: "Pick at least one event to send.",
  create: "The webhook could not be created.",
  update: "The webhook could not be updated.",
  delete: "The webhook could not be deleted.",
  forbidden: "Your role does not allow this action.",
  auth: "Your session expired. Sign in again.",
};

const EVENT_LABEL: Map<string, string> = new Map(
  WEBHOOK_EVENTS.map((event) => [event.id, event.label]),
);

function when(value: string | null) {
  if (!value) return "never";
  return new Date(value).toLocaleString("en-GB", {
    dateStyle: "short",
    timeStyle: "short",
  });
}

export default async function WebhooksPage({
  searchParams,
}: {
  searchParams: {
    org?: string;
    error?: string;
    created?: string;
    secret?: string;
    tested?: string;
    enabled?: string;
    disabled?: string;
    deleted?: string;
  };
}) {
  const { state, active, memberships, message, canManage } = await resolveOrg(
    searchParams.org,
  );

  if (state !== "ready" || !active) {
    return (
      <div className="flex flex-1 flex-col gap-5">
        <PageHeader title="Webhooks" className="mb-0" />
        <SetupNotice
          title={
            state === "missing"
              ? "Multi-tenant schema not installed"
              : state === "unavailable"
                ? "The database is unreachable"
                : "No organization yet"
          }
          description={
            state === "ready"
              ? "Create an organization before adding webhook endpoints."
              : state === "missing"
                ? "Webhooks live in the webhooks table from the platform migration."
                : `Organizations could not be loaded: ${message ?? "unknown error"}.`
          }
          steps={["Open Organizations", "Reload this page"]}
        />
      </div>
    );
  }

  const supabase = createClient();
  const [{ data: hooks, error: hooksError }, { data: deliveries }] =
    await Promise.all([
      supabase
        .from("webhooks")
        .select(
          "id, url, description, events, enabled, created_at, last_delivery_at, last_status, last_error",
        )
        .eq("org_id", active.organization.id)
        .order("created_at", { ascending: false }),
      supabase
        .from("webhook_deliveries")
        .select(
          "id, webhook_id, event, status_code, ok, duration_ms, error, created_at",
        )
        .eq("org_id", active.organization.id)
        .order("created_at", { ascending: false })
        .limit(20),
    ]);

  const webhooks = (hooks ?? []) as WebhookRow[];
  const history = (deliveries ?? []) as Delivery[];
  const urlById = new Map(webhooks.map((hook) => [hook.id, hook.url]));
  const errorMessage = searchParams.error ? ERRORS[searchParams.error] : null;

  return (
    <div className="flex flex-1 flex-col gap-5">
      <PageHeader
        title="Webhooks"
        description={`Signed event deliveries for ${active.organization.name}.`}
        className="mb-0"
      />

      {errorMessage && (
        <p
          role="alert"
          className="rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
        >
          {errorMessage}
        </p>
      )}

      {searchParams.secret && (
        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5">
          <p className="text-sm font-medium text-emerald-700 dark:text-emerald-400">
            Copy the signing secret now: it is shown once and only the server
            can read it afterwards.
          </p>
          <p className="mt-1 break-all font-mono text-xs text-emerald-700 dark:text-emerald-400">
            {searchParams.secret}
          </p>
        </div>
      )}

      {searchParams.tested && (
        <p className="rounded-lg border border-border bg-card px-3.5 py-2.5 text-sm text-muted-foreground">
          Test event sent. Check the delivery below.
        </p>
      )}

      {hooksError && (
        <SetupNotice
          title="Webhooks could not be loaded"
          description={hooksError.message}
          steps={["Reload this page"]}
        />
      )}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="dash-card overflow-hidden">
          {webhooks.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-14 text-center">
              <Webhook className="h-6 w-6 text-muted-foreground" />
              <p className="mt-3 text-sm font-medium text-foreground">
                No endpoint yet
              </p>
              <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                Cortex posts a signed JSON body to your URL whenever one of the
                selected events happens.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-border/70">
              {webhooks.map((hook) => (
                <li key={hook.id} className="px-4 py-3.5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-mono text-sm text-foreground">
                        {hook.url}
                      </p>
                      {hook.description && (
                        <p className="truncate text-xs text-muted-foreground">
                          {hook.description}
                        </p>
                      )}
                      <p className="mt-1 flex flex-wrap gap-1">
                        {hook.events.map((event) => (
                          <span
                            key={event}
                            className="rounded border border-border bg-muted/40 px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground"
                          >
                            {EVENT_LABEL.get(event) ?? event}
                          </span>
                        ))}
                      </p>
                      <p className="mt-1 text-[11px] text-muted-foreground">
                        Last delivery {when(hook.last_delivery_at)}
                        {hook.last_status ? ` · HTTP ${hook.last_status}` : ""}
                        {hook.last_error ? ` · ${hook.last_error}` : ""}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-3 text-xs">
                      <span
                        className={
                          hook.enabled
                            ? "font-medium text-emerald-600 dark:text-emerald-400"
                            : "font-medium text-muted-foreground"
                        }
                      >
                        {hook.enabled ? "Active" : "Paused"}
                      </span>
                      {canManage && (
                        <>
                          <form action={sendTestWebhook}>
                            <input
                              type="hidden"
                              name="org"
                              value={active.organization.id}
                            />
                            <input
                              type="hidden"
                              name="webhook"
                              value={hook.id}
                            />
                            <button
                              type="submit"
                              className="font-medium text-foreground hover:opacity-70"
                            >
                              Send test
                            </button>
                          </form>
                          <form action={toggleWebhook}>
                            <input
                              type="hidden"
                              name="org"
                              value={active.organization.id}
                            />
                            <input
                              type="hidden"
                              name="webhook"
                              value={hook.id}
                            />
                            <input
                              type="hidden"
                              name="enabled"
                              value={hook.enabled ? "false" : "true"}
                            />
                            <button
                              type="submit"
                              className="font-medium text-muted-foreground hover:text-foreground"
                            >
                              {hook.enabled ? "Pause" : "Resume"}
                            </button>
                          </form>
                          <form action={deleteWebhook}>
                            <input
                              type="hidden"
                              name="org"
                              value={active.organization.id}
                            />
                            <input
                              type="hidden"
                              name="webhook"
                              value={hook.id}
                            />
                            <button
                              type="submit"
                              className="font-medium text-destructive hover:opacity-80"
                            >
                              Delete
                            </button>
                          </form>
                        </>
                      )}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {canManage ? (
          <div className="dash-card p-5">
            <h2 className="text-sm font-semibold text-foreground">
              New endpoint
            </h2>
            <form action={createWebhook} className="mt-4 flex flex-col gap-3">
              <input type="hidden" name="org" value={active.organization.id} />
              <label className="flex flex-col gap-1.5 text-xs font-medium text-muted-foreground">
                Endpoint URL
                <input
                  name="url"
                  type="url"
                  required
                  placeholder="https://example.com/cortex/hooks"
                  className="h-9 rounded-lg border border-border bg-card px-3 text-sm text-foreground outline-none focus:border-primary"
                />
              </label>
              <label className="flex flex-col gap-1.5 text-xs font-medium text-muted-foreground">
                Description
                <input
                  name="description"
                  maxLength={120}
                  placeholder="Slack relay"
                  className="h-9 rounded-lg border border-border bg-card px-3 text-sm text-foreground outline-none focus:border-primary"
                />
              </label>
              <fieldset className="flex flex-col gap-1.5">
                <legend className="text-xs font-medium text-muted-foreground">
                  Events
                </legend>
                {WEBHOOK_EVENTS.map((event) => (
                  <label
                    key={event.id}
                    className="flex items-center gap-2 text-xs text-foreground"
                  >
                    <input
                      type="checkbox"
                      name="events"
                      value={event.id}
                      defaultChecked={event.id === "invitation.created"}
                      className="h-3.5 w-3.5 rounded border-border"
                    />
                    {event.label}
                  </label>
                ))}
              </fieldset>
              <button
                type="submit"
                className="inline-flex h-9 items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90"
              >
                Create endpoint
              </button>
            </form>
            <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
              Requests carry{" "}
              <span className="font-mono">X-Cortex-Signature</span>: an
              HMAC-SHA256 of the exact body, keyed with the secret shown after
              creation.
            </p>
          </div>
        ) : (
          <div className="dash-card p-5 text-xs text-muted-foreground">
            Only owners and admins can manage webhooks.
          </div>
        )}
      </div>

      <div className="dash-card overflow-hidden">
        <div className="border-b border-border/70 px-4 py-3">
          <h2 className="text-sm font-semibold text-foreground">
            Recent deliveries
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            The last 20 attempts, newest first.
          </p>
        </div>
        {history.length === 0 ? (
          <p className="px-4 py-6 text-center text-xs text-muted-foreground">
            Nothing delivered yet. Use “Send test” to try an endpoint.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-left text-sm">
              <thead>
                <tr className="border-b border-border/70 text-xs text-muted-foreground">
                  <th className="px-4 py-2 font-medium">When</th>
                  <th className="px-4 py-2 font-medium">Event</th>
                  <th className="px-4 py-2 font-medium">Endpoint</th>
                  <th className="px-4 py-2 font-medium">Result</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {history.map((delivery) => (
                  <tr key={delivery.id}>
                    <td className="px-4 py-2.5 text-xs text-muted-foreground">
                      {when(delivery.created_at)}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-xs text-foreground">
                      {delivery.event}
                    </td>
                    <td className="max-w-[240px] truncate px-4 py-2.5 font-mono text-xs text-muted-foreground">
                      {urlById.get(delivery.webhook_id) ?? "—"}
                    </td>
                    <td className="px-4 py-2.5 text-xs">
                      <span
                        className={
                          delivery.ok
                            ? "font-medium text-emerald-600 dark:text-emerald-400"
                            : "font-medium text-destructive"
                        }
                      >
                        {delivery.ok
                          ? `${delivery.status_code ?? 200} ok`
                          : (delivery.error ?? "failed")}
                      </span>
                      {delivery.duration_ms !== null && (
                        <span className="ml-2 text-muted-foreground">
                          {delivery.duration_ms} ms
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {memberships.length > 1 && (
        <div className="flex flex-wrap gap-1.5">
          {memberships.map(({ organization }) => (
            <Link
              key={organization.id}
              href={`/dashboard/webhooks?org=${organization.id}`}
              className="rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground hover:bg-accent hover:text-foreground"
            >
              {organization.name}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
