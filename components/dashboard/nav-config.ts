import {
  Activity,
  Blocks,
  Bot,
  BarChart3,
  Bell,
  Boxes,
  Building2,
  Container,
  CreditCard,
  Github,
  Gitlab,
  KeyRound,
  LayoutDashboard,
  Lock,
  LockKeyhole,
  ScrollText,
  Settings,
  SquareTerminal,
  Terminal,
  UserRound,
  Users,
  Wallet,
  Webhook,
  type LucideIcon,
} from "lucide-react";

/** live = real backend wiring, beta = partial, planned = route exists, backend not connected. */
export type NavStatus = "live" | "beta" | "planned";

export type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  status: NavStatus;
  exact?: boolean;
};

export type NavGroup = {
  label: string;
  items: NavItem[];
  collapsible?: boolean;
  defaultOpen?: boolean;
};

export const NAV_GROUPS: NavGroup[] = [
  {
    label: "Dashboard",
    items: [
      {
        label: "Overview",
        href: "/dashboard",
        icon: LayoutDashboard,
        status: "live",
        exact: true,
      },
      {
        label: "Your Profile",
        href: "/dashboard/profile",
        icon: UserRound,
        status: "live",
      },
      {
        label: "Organizations",
        href: "/dashboard/organizations",
        icon: Building2,
        status: "beta",
      },
      {
        label: "Usage",
        href: "/dashboard/usage",
        icon: BarChart3,
        status: "live",
      },
      {
        label: "Request Logs",
        href: "/dashboard/logs",
        icon: ScrollText,
        status: "beta",
      },
    ],
  },
  {
    label: "AI Platform",
    collapsible: true,
    defaultOpen: true,
    items: [
      {
        label: "Cloud Agent",
        href: "/dashboard/cloud/agent",
        icon: Bot,
        status: "planned",
      },
      {
        label: "Agent Sessions",
        href: "/dashboard/cloud/sessions",
        icon: SquareTerminal,
        status: "beta",
      },
      {
        label: "Integrations",
        href: "/dashboard/integrations",
        icon: Blocks,
        status: "planned",
      },
    ],
  },
  {
    label: "Developer Tools",
    collapsible: true,
    defaultOpen: false,
    items: [
      {
        label: "GitHub",
        href: "/dashboard/integrations/github",
        icon: Github,
        status: "planned",
      },
      {
        label: "GitLab",
        href: "/dashboard/integrations/gitlab",
        icon: Gitlab,
        status: "planned",
      },
      {
        label: "Docker",
        href: "/dashboard/environments",
        icon: Container,
        status: "planned",
      },
      {
        label: "Webhooks / Triggers",
        href: "/dashboard/webhooks",
        icon: Webhook,
        status: "planned",
      },
      {
        label: "API Keys",
        href: "/dashboard/api-keys",
        icon: KeyRound,
        status: "planned",
      },
      {
        label: "Environments",
        href: "/dashboard/environments",
        icon: Boxes,
        status: "planned",
      },
    ],
  },
  {
    label: "Organization",
    collapsible: true,
    defaultOpen: false,
    items: [
      {
        label: "Team Members",
        href: "/dashboard/organization/members",
        icon: Users,
        status: "beta",
      },
      {
        label: "Organizations",
        href: "/dashboard/organizations",
        icon: Building2,
        status: "beta",
      },
      {
        label: "Roles & Permissions",
        href: "/dashboard/organization/roles",
        icon: Lock,
        status: "planned",
      },
      {
        label: "Activity Logs",
        href: "/dashboard/organization/activity",
        icon: Activity,
        status: "planned",
      },
    ],
  },
  {
    label: "Account",
    collapsible: true,
    defaultOpen: false,
    items: [
      {
        label: "Your Profile",
        href: "/dashboard/profile",
        icon: UserRound,
        status: "live",
      },
      {
        label: "Notifications",
        href: "/dashboard/settings/notifications",
        icon: Bell,
        status: "planned",
      },
      {
        label: "Billing",
        href: "/dashboard/billing",
        icon: CreditCard,
        status: "live",
      },
      {
        label: "Usage & Credits",
        href: "/dashboard/usage?tab=credits",
        icon: Wallet,
        status: "live",
      },
      {
        label: "Settings",
        href: "/dashboard/settings",
        icon: Settings,
        status: "planned",
      },
      {
        label: "Security",
        href: "/dashboard/settings/security",
        icon: LockKeyhole,
        status: "planned",
      },
    ],
  },
];

export function isNavItemActive(pathname: string, item: NavItem) {
  const href = item.href.split("?")[0];
  if (item.exact) return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}
