import {
  Activity,
  BarChart3,
  Bell,
  Blocks,
  Boxes,
  Building2,
  CreditCard,
  Database,
  FolderGit2,
  Github,
  Gitlab,
  KeyRound,
  LayoutDashboard,
  Lock,
  ScrollText,
  Settings,
  Shield,
  Sparkles,
  Terminal,
  UserRound,
  Users,
  Webhook,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  title: string;
  url: string;
  icon: LucideIcon;
  shortcut?: string[];
  exact?: boolean;
  defaultOpen?: boolean;
  items?: Omit<NavItem, "items">[];
};

export type NavGroup = {
  label: string;
  items: NavItem[];
};

export const NAV_GROUPS: NavGroup[] = [
  {
    label: "Overview",
    items: [
      {
        title: "Dashboard",
        url: "/dashboard",
        icon: LayoutDashboard,
        exact: true,
        shortcut: ["D", "D"],
      },
      {
        title: "Organizations",
        url: "/dashboard/organizations",
        icon: Building2,
        shortcut: ["O", "O"],
      },
      {
        title: "Team",
        url: "/dashboard/organization/members",
        icon: Users,
        shortcut: ["T", "M"],
      },
      {
        title: "Usage",
        url: "/dashboard/usage",
        icon: BarChart3,
        shortcut: ["U", "S"],
      },
      {
        title: "Request Logs",
        url: "/dashboard/logs",
        icon: ScrollText,
        shortcut: ["L", "G"],
      },
    ],
  },
  {
    label: "Platform",
    items: [
      {
        title: "Projects",
        url: "/dashboard/projects",
        icon: FolderGit2,
        shortcut: ["P", "J"],
      },
      {
        title: "Models",
        url: "/dashboard/models",
        icon: Sparkles,
        shortcut: ["M", "O"],
      },
      {
        title: "Integrations",
        url: "/dashboard/integrations",
        icon: Blocks,
        defaultOpen: false,
        items: [
          {
            title: "All Integrations",
            url: "/dashboard/integrations",
            icon: Blocks,
            exact: true,
          },
          {
            title: "GitHub",
            url: "/dashboard/integrations/github",
            icon: Github,
          },
          {
            title: "GitLab",
            url: "/dashboard/integrations/gitlab",
            icon: Gitlab,
          },
        ],
      },
      {
        title: "Developer Tools",
        url: "#developer-tools",
        icon: Terminal,
        defaultOpen: false,
        items: [
          {
            title: "API Keys",
            url: "/dashboard/api-keys",
            icon: KeyRound,
          },
          {
            title: "Webhooks",
            url: "/dashboard/webhooks",
            icon: Webhook,
          },
          {
            title: "Environments",
            url: "/dashboard/environments",
            icon: Boxes,
          },
          {
            title: "Database Setup",
            url: "/dashboard/setup",
            icon: Database,
          },
        ],
      },
      {
        title: "Governance",
        url: "#governance",
        icon: Lock,
        defaultOpen: false,
        items: [
          {
            title: "Roles & Permissions",
            url: "/dashboard/organization/roles",
            icon: Lock,
          },
          {
            title: "Activity Logs",
            url: "/dashboard/organization/activity",
            icon: Activity,
          },
        ],
      },
    ],
  },
  {
    label: "Account",
    items: [
      {
        title: "Profile",
        url: "/dashboard/profile",
        icon: UserRound,
        shortcut: ["P", "R"],
      },
      {
        title: "Notifications",
        url: "/dashboard/notifications",
        icon: Bell,
        shortcut: ["N", "N"],
      },
      {
        title: "Billing",
        url: "/dashboard/billing",
        icon: CreditCard,
        shortcut: ["B", "B"],
      },
      {
        title: "Settings",
        url: "/dashboard/settings",
        icon: Settings,
        shortcut: ["S", "S"],
        defaultOpen: false,
        items: [
          {
            title: "Profile",
            url: "/dashboard/settings/profile",
            icon: UserRound,
          },
          {
            title: "Account",
            url: "/dashboard/settings/account",
            icon: Settings,
          },
          {
            title: "Security",
            url: "/dashboard/settings/security",
            icon: Shield,
          },
          {
            title: "Notifications",
            url: "/dashboard/settings/notifications",
            icon: Bell,
          },
        ],
      },
    ],
  },
];

export function matchesPath(pathname: string, url: string, exact?: boolean) {
  if (!url || url.startsWith("#")) return false;
  const cleanUrl = url.split("?")[0];
  if (exact) return pathname === cleanUrl;
  return (
    pathname === cleanUrl ||
    (cleanUrl !== "/" && pathname.startsWith(`${cleanUrl}/`))
  );
}

/** Longest matching URL wins so nested pages highlight only the most specific link. */
export function getActiveUrl(
  pathname: string,
  groups: NavGroup[] = NAV_GROUPS,
) {
  let best: string | undefined;
  for (const group of groups) {
    for (const item of group.items) {
      if (matchesPath(pathname, item.url, item.exact)) {
        if (!best || item.url.length > best.length) best = item.url;
      }
      if (item.items) {
        for (const child of item.items) {
          if (matchesPath(pathname, child.url, child.exact)) {
            if (!best || child.url.length > best.length) best = child.url;
          }
        }
      }
    }
  }
  return best;
}

export const BREADCRUMB_LABELS: Record<string, string> = {
  dashboard: "Dashboard",
  overview: "Overview",
  profile: "Profile",
  organizations: "Organizations",
  organization: "Organization",
  usage: "Usage",
  logs: "Request Logs",
  agent: "Cloud Agent",
  integrations: "Integrations",
  github: "GitHub",
  gitlab: "GitLab",
  webhooks: "Webhooks",
  models: "Models",
  "api-keys": "API Keys",
  environments: "Environments",
  members: "Team Members",
  roles: "Roles & Permissions",
  activity: "Activity Logs",
  settings: "Settings",
  account: "Account",
  appearance: "Appearance",
  security: "Security",
  notifications: "Notifications",
  billing: "Billing",
  setup: "Database Setup",
  success: "Success",
};
