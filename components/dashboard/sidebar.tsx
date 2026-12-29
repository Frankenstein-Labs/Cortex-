"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard, User, Building2, BarChart3, FileText, Sparkles, Cloud, Activity,
  FolderGit2, Code2, Terminal, FolderTree, Globe, ShieldCheck, Cpu, Server, Plug,
  Github, Gitlab, Container, Webhook, Key, Layers, Users, Shield, ClipboardList,
  Bell, CreditCard, Settings, Lock, X, ChevronDown,
} from "lucide-react";

type NavItem = { label: string; href: string; icon: any };

type Section = { title: string; items: NavItem[] };

const sections: Section[] = [
  { title: "DASHBOARD", items: [
    { label: "Overview", href: "/dashboard", icon: LayoutDashboard },
    { label: "Your Profile", href: "/dashboard/profile", icon: User },
    { label: "Organizations", href: "/dashboard/organizations", icon: Building2 },
    { label: "Usage", href: "/dashboard/usage", icon: BarChart3 },
    { label: "Request Logs", href: "/dashboard/request-logs", icon: FileText },
  ]},
  { title: "AI PLATFORM", items: [
    { label: "AI Workspace", href: "/dashboard/ai/workspace", icon: Sparkles },
    { label: "Cloud Agent", href: "/dashboard/ai/cloud-agent", icon: Cloud },
    { label: "Agent Sessions", href: "/dashboard/ai/sessions", icon: Activity },
    { label: "Projects", href: "/dashboard/ai/projects", icon: FolderGit2 },
    { label: "Repository Explorer", href: "/dashboard/ai/repos", icon: FolderGit2 },
    { label: "Code Studio", href: "/dashboard/ai/code-studio", icon: Code2 },
    { label: "Terminal", href: "/dashboard/ai/terminal", icon: Terminal },
    { label: "File Explorer", href: "/dashboard/ai/files", icon: FolderTree },
    { label: "Browser", href: "/dashboard/ai/browser", icon: Globe },
    { label: "Code Reviewer", href: "/dashboard/ai/code-reviewer", icon: ShieldCheck },
    { label: "Security Agent", href: "/dashboard/ai/security", icon: Shield },
    { label: "Model Hub", href: "/dashboard/ai/models", icon: Cpu },
    { label: "MCP Servers", href: "/dashboard/ai/mcp", icon: Server },
    { label: "Integrations", href: "/dashboard/ai/integrations", icon: Plug },
    { label: "Execution History", href: "/dashboard/ai/history", icon: ClipboardList },
  ]},
  { title: "DEVELOPER TOOLS", items: [
    { label: "GitHub", href: "/dashboard/dev/github", icon: Github },
    { label: "GitLab", href: "/dashboard/dev/gitlab", icon: Gitlab },
    { label: "Docker", href: "/dashboard/dev/docker", icon: Container },
    { label: "Webhooks / Triggers", href: "/dashboard/dev/webhooks", icon: Webhook },
    { label: "API Keys", href: "/dashboard/dev/api-keys", icon: Key },
    { label: "Environments", href: "/dashboard/dev/environments", icon: Layers },
  ]},
  { title: "ORGANIZATION", items: [
    { label: "Team Members", href: "/dashboard/org/members", icon: Users },
    { label: "Organizations", href: "/dashboard/organizations", icon: Building2 },
    { label: "Roles & Permissions", href: "/dashboard/org/roles", icon: Shield },
    { label: "Activity Logs", href: "/dashboard/org/activity", icon: ClipboardList },
  ]},
  { title: "ACCOUNT", items: [
    { label: "Your Profile", href: "/dashboard/profile", icon: User },
    { label: "Notifications", href: "/dashboard/notifications", icon: Bell },
    { label: "Billing", href: "/dashboard/billing", icon: CreditCard },
    { label: "Usage & Credits", href: "/dashboard/usage", icon: BarChart3 },
    { label: "Settings", href: "/dashboard/settings", icon: Settings },
    { label: "Security", href: "/dashboard/security", icon: Lock },
  ]},
];

export default function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const pathname = usePathname();
  return (
    <>
      {open && <div className="fixed inset-0 z-40 bg-black/60 lg:hidden" onClick={onClose} />}
      <aside className={cn(
        "fixed top-0 left-0 z-50 h-screen w-64 bg-[#0b0f14] border-r border-white/5 flex flex-col transition-transform duration-200",
        open ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
      )}>
        <div className="flex items-center justify-between px-4 py-4 border-b border-white/5">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-emerald-500/20 flex items-center justify-center text-emerald-400 font-bold">C</div>
            <span className="font-semibold text-white">Cortex.ai</span>
          </div>
          <button className="lg:hidden text-gray-400" onClick={onClose}><X size={18}/></button>
        </div>
        <nav className="flex-1 overflow-y-auto px-2 py-3 space-y-4">
          {sections.map((s) => (
            <div key={s.title}>
              <div className="px-2 mb-1 text-[10px] font-semibold tracking-wider text-gray-500 uppercase">{s.title}</div>
              <ul className="space-y-0.5">
                {s.items.map((it) => {
                  const active = pathname === it.href;
                  const Icon = it.icon;
                  return (
                    <li key={it.href + it.label}>
                      <Link href={it.href} onClick={onClose} className={cn(
                        "flex items-center gap-3 rounded-md px-2 py-1.5 text-sm transition",
                        active ? "bg-white/10 text-white" : "text-gray-400 hover:text-white hover:bg-white/5"
                      )}>
                        <Icon size={16} className="shrink-0" />
                        <span className="truncate">{it.label}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
        <div className="border-t border-white/5 px-3 py-3">
          <div className="flex items-center gap-2 text-sm text-gray-400">
            <div className="h-8 w-8 rounded-full bg-gray-700" />
            <div className="min-w-0">
              <div className="text-white truncate">Account</div>
              <div className="text-xs truncate text-gray-500">Frankenstein-Labs</div>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}