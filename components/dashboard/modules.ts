export type ModuleStatus = "live" | "beta" | "planned";

export type ModuleDef = {
  title: string;
  subtitle: string;
  status: ModuleStatus;
  capabilities: string[];
  requires: string[];
};

export const MODULES = {
  workspace: {
    title: "AI Workspace",
    subtitle:
      "Start a task, pick a project and watch the agent work in real time.",
    status: "planned",
    capabilities: [
      "Conversation with the agent, streamed token by token",
      "Create a task from a prompt, a repository or a file attachment",
      "Project and repository selection",
      "Live activity: tool calls, commands, diffs",
      "Task history and resumable conversations",
      "Artifacts: patches, files, logs",
    ],
    requires: [
      "An OpenHands runtime (agent-server or OpenHands Cloud key)",
      "agent_sessions and agent_tasks tables with org-scoped RLS",
      "A streaming endpoint (SSE) proxied by the BFF",
    ],
  },
  logs: {
    title: "Request Logs",
    subtitle: "Every API request made with your keys, with cost and latency.",
    status: "planned",
    capabilities: [
      "Per-request log: route, model, tokens, latency, status",
      "Filter by key, project, date range and status code",
      "Export to CSV",
    ],
    requires: [
      "A request_logs table written by the Cortex API",
      "A retention policy per plan",
    ],
  },
  sessions: {
    title: "Agent Sessions",
    subtitle: "Every sandbox conversation, its state and its cost.",
    status: "planned",
    capabilities: [
      "List sessions with status, project, runtime and duration",
      "Open a session to replay its conversation",
      "Stop a running session",
    ],
    requires: [
      "agent_sessions table",
      "A runtime adapter that can list and stop sandboxes",
    ],
  },
  projects: {
    title: "Projects",
    subtitle: "One workspace per repository, with its own environment.",
    status: "planned",
    capabilities: [
      "Create a project and attach a GitHub or GitLab repository",
      "Choose the runtime image and the environment variables",
      "See the tasks and sessions attached to the project",
    ],
    requires: [
      "projects and repo_links tables",
      "A GitHub App or GitLab OAuth app with repository access",
    ],
  },
  repo: {
    title: "Repository Explorer",
    subtitle: "Browse the repository attached to this project.",
    status: "planned",
    capabilities: [
      "File tree with lazy loading",
      "Read-only file viewer with syntax highlighting",
      "Blame and history per file",
    ],
    requires: [
      "A GitHub/GitLab token with read access",
      "A projects row for the requested project id",
    ],
  },
  studio: {
    title: "Code Studio",
    subtitle: "Edit the working copy of the project inside its sandbox.",
    status: "planned",
    capabilities: [
      "Edit and save files in the sandbox",
      "Review the agent's diff before applying it",
      "Commit and open a pull request",
    ],
    requires: [
      "A running sandbox with a filesystem API",
      "A git identity configured per organization",
    ],
  },
  terminal: {
    title: "Terminal",
    subtitle: "A shell inside the project sandbox.",
    status: "planned",
    capabilities: [
      "Interactive shell over WebSocket",
      "Command history per session",
      "Read-only mode for viewers",
    ],
    requires: [
      "A sandbox runtime exposing a PTY",
      "A WebSocket proxy in the BFF with per-org authorization",
    ],
  },
  files: {
    title: "File Explorer",
    subtitle: "Upload, download and inspect files in the sandbox.",
    status: "planned",
    capabilities: [
      "Browse the sandbox filesystem",
      "Upload and download files",
      "Preview images and text",
    ],
    requires: ["A sandbox runtime with a filesystem API"],
  },
  browser: {
    title: "Browser",
    subtitle: "Let the agent browse the running application.",
    status: "planned",
    capabilities: [
      "Open the app served by the sandbox",
      "Screenshots taken by the agent during a task",
      "Manual interaction when the agent gets stuck",
    ],
    requires: ["A sandbox exposing an HTTP port", "A VNC or screencast bridge"],
  },
  reviewer: {
    title: "Code Reviewer",
    subtitle: "Review a pull request or a local diff before merging.",
    status: "planned",
    capabilities: [
      "Review a GitHub pull request by number",
      "Find bugs, risky patterns and missing tests",
      "Post the review as a comment on the PR",
    ],
    requires: [
      "A GitHub token with pull request write access",
      "The reviewer agent profile configured in the runtime",
    ],
  },
  security: {
    title: "Security Agent",
    subtitle: "Dependency and configuration review for a project.",
    status: "planned",
    capabilities: [
      "Dependency audit from the lockfile",
      "Secret and dangerous configuration detection",
      "A report with severity and remediation steps",
    ],
    requires: [
      "The project lockfile or a clone of the repository",
      "A scanner runtime (audit tooling installed in the sandbox)",
    ],
  },
  models: {
    title: "Model Hub",
    subtitle: "Choose the models your agents run on.",
    status: "planned",
    capabilities: [
      "List available Cortex and third-party models",
      "Configure provider credentials per organization",
      "Set the default model per agent profile",
    ],
    requires: [
      "model_providers table with encrypted credentials",
      "A key-management endpoint in the Cortex API",
    ],
  },
  mcp: {
    title: "MCP Servers",
    subtitle: "Connect Model Context Protocol servers to your agents.",
    status: "planned",
    capabilities: [
      "Register an MCP server (stdio, SSE or HTTP)",
      "Test the connection and list its tools",
      "Enable per agent profile, with a tool allowlist",
    ],
    requires: [
      "mcp_servers table with encrypted secrets",
      "A runtime that can load MCP configs per session",
    ],
  },
  integrations: {
    title: "Integrations",
    subtitle: "The services your agents and automations can use.",
    status: "planned",
    capabilities: [
      "GitHub and GitLab connections",
      "Slack, Linear and Jira notifications",
      "Enable or disable an integration per organization",
    ],
    requires: [
      "OAuth apps registered for Cortex",
      "integrations table with per-org credentials",
    ],
  },
  github: {
    title: "GitHub",
    subtitle: "Repository access for projects, reviews and automations.",
    status: "planned",
    capabilities: [
      "Install the Cortex GitHub App on selected repositories",
      "List repositories the organization granted",
      "Open pull requests from an agent session",
    ],
    requires: [
      "A GitHub App (client id, private key, webhook secret)",
      "github_installations table",
    ],
  },
  gitlab: {
    title: "GitLab",
    subtitle: "Repository access for GitLab projects.",
    status: "planned",
    capabilities: [
      "Connect a GitLab account with OAuth",
      "List projects and import one as a Cortex project",
      "Open merge requests from an agent session",
    ],
    requires: ["A GitLab OAuth application", "gitlab_connections table"],
  },
  webhooks: {
    title: "Webhooks / Triggers",
    subtitle: "Start an agent when something happens elsewhere.",
    status: "planned",
    capabilities: [
      "Create a webhook URL per organization",
      "Sign payloads and verify signatures",
      "Trigger a task template from an event",
    ],
    requires: [
      "webhooks table with a signing secret",
      "A queue that accepts triggered tasks",
    ],
  },
  apiKeys: {
    title: "API Keys",
    subtitle: "Programmatic access to the Cortex API.",
    status: "planned",
    capabilities: [
      "Create a key with scoped permissions",
      "Show the key once, store only its hash",
      "Revoke a key immediately",
    ],
    requires: ["api_keys table (hash + scopes + last used at)"],
  },
  environments: {
    title: "Environments",
    subtitle: "Runtime images and variables available to projects.",
    status: "planned",
    capabilities: [
      "Define an environment (image, setup command, variables)",
      "Reuse it across projects",
      "Inspect which projects use it",
    ],
    requires: [
      "environments table with encrypted variables",
      "A runtime that can build or pull images",
    ],
  },
  executions: {
    title: "Execution History",
    subtitle: "Every agent run, with its status, duration and cost.",
    status: "planned",
    capabilities: [
      "Timeline of executions across projects",
      "Filter by status, project and agent profile",
      "Open the full transcript of an execution",
    ],
    requires: ["executions table", "Usage and cost reported by the runtime"],
  },
  organizations: {
    title: "Organizations",
    subtitle: "The tenant that owns projects, members and billing.",
    status: "beta",
    capabilities: [
      "Create an organization and invite members",
      "Switch the active organization",
      "Everything below it is isolated by RLS",
    ],
    requires: [
      "organizations and org_members tables (migration ready)",
      "An onboarding flow to create the first organization",
    ],
  },
  members: {
    title: "Team Members",
    subtitle: "Who can access this organization and with which role.",
    status: "planned",
    capabilities: [
      "Invite by email with a role",
      "Change or revoke a role",
      "See pending invitations",
    ],
    requires: [
      "org_members table with roles",
      "An email provider for invitations",
    ],
  },
  roles: {
    title: "Roles & Permissions",
    subtitle: "Owner, admin, developer and viewer.",
    status: "planned",
    capabilities: [
      "See what each role can do",
      "Assign a role per member",
      "Enforce the role in every route handler",
    ],
    requires: ["A permission map shared by the BFF and the UI"],
  },
  activity: {
    title: "Activity Logs",
    subtitle: "Who changed what, and when.",
    status: "planned",
    capabilities: [
      "Audit trail for members, keys, projects and billing",
      "Filter by actor, action and date",
    ],
    requires: ["audit_log table written by the BFF"],
  },
  settings: {
    title: "Settings",
    subtitle: "Organization preferences and defaults.",
    status: "planned",
    capabilities: [
      "Rename the organization and set its slug",
      "Default project environment",
      "Delete the organization",
    ],
    requires: ["organizations table", "Owner-only authorization"],
  },
  notifications: {
    title: "Notifications",
    subtitle: "What Cortex tells you about, and where.",
    status: "planned",
    capabilities: [
      "Choose channels: in-app, email, Slack",
      "Per-event preferences: task finished, task failed, quota",
    ],
    requires: ["notifications_preferences table", "A delivery worker"],
  },
  accountSecurity: {
    title: "Security",
    subtitle: "Password, sessions and two-factor authentication.",
    status: "planned",
    capabilities: [
      "Change the password",
      "See and revoke active sessions",
      "Enable two-factor authentication",
    ],
    requires: ["Supabase auth settings for MFA", "A sessions list endpoint"],
  },
} satisfies Record<string, ModuleDef>;

export type ModuleKey = keyof typeof MODULES;
