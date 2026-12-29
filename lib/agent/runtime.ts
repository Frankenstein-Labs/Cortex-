/**
 * Execution layer contract. The UI and the route handlers only ever talk to
 * this interface, so the runtime behind it can change without touching pages.
 *
 * Two adapters are planned:
 *  - openhands-cloud  : OpenHands Cloud REST V1 (app.all-hands.dev)
 *  - agent-server     : a self-hosted OpenHands agent-server (Docker/K8s)
 *
 * Neither is configured in this deployment yet, so getAgentRuntime() returns
 * the "none" adapter and every caller must handle `configured: false`
 * explicitly instead of pretending a task ran.
 */

export type AgentRuntimeId = "openhands-cloud" | "agent-server" | "none";

export type AgentEvent =
  | {
      type: "status";
      status: "queued" | "running" | "idle" | "stopped" | "failed";
    }
  | { type: "message"; role: "agent" | "user"; text: string }
  | { type: "action"; tool: string; detail: string }
  | { type: "observation"; tool: string; detail: string }
  | { type: "diff"; path: string; patch: string }
  | { type: "error"; message: string };

export type CreateSessionInput = {
  orgId: string;
  projectId?: string;
  userId: string;
  prompt: string;
  /** Files attached to the first message, already uploaded by the BFF. */
  attachments?: { name: string; url: string }[];
};

export type SessionHandle = {
  runtimeSessionId: string;
  /** Where the user can watch the session, when the runtime exposes one. */
  conversationUrl?: string;
};

export type SessionSnapshot = {
  runtimeSessionId: string;
  status: "queued" | "running" | "idle" | "stopped" | "failed";
  costUsd?: number;
};

export interface AgentRuntime {
  id: AgentRuntimeId;
  /** False means the deployment has no execution backend: callers must degrade. */
  configured: boolean;
  createSession(input: CreateSessionInput): Promise<SessionHandle>;
  sendMessage(
    runtimeSessionId: string,
    text: string,
  ): AsyncIterable<AgentEvent>;
  getSession(runtimeSessionId: string): Promise<SessionSnapshot>;
  stopSession(runtimeSessionId: string): Promise<void>;
}

export class RuntimeNotConfiguredError extends Error {
  constructor() {
    super(
      "No agent runtime is configured. Set OPENHANDS_CLOUD_API_KEY or AGENT_SERVER_URL to enable execution.",
    );
    this.name = "RuntimeNotConfiguredError";
  }
}

const notConfigured: AgentRuntime = {
  id: "none",
  configured: false,
  async createSession() {
    throw new RuntimeNotConfiguredError();
  },
  // eslint-disable-next-line require-yield
  async *sendMessage() {
    throw new RuntimeNotConfiguredError();
  },
  async getSession() {
    throw new RuntimeNotConfiguredError();
  },
  async stopSession() {
    throw new RuntimeNotConfiguredError();
  },
};

export function getAgentRuntime(): AgentRuntime {
  // Adapters land with phase 3; the contract is already the one they must meet.
  return notConfigured;
}

export function describeRuntime(): {
  id: AgentRuntimeId;
  configured: boolean;
  hint: string;
} {
  const runtime = getAgentRuntime();
  return {
    id: runtime.id,
    configured: runtime.configured,
    hint: runtime.configured
      ? "Execution backend reachable."
      : "Set OPENHANDS_CLOUD_API_KEY or AGENT_SERVER_URL to enable agent execution.",
  };
}
