"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Command } from "cmdk";
import {
  Bot,
  Search,
  Settings,
  UserRound,
  CreditCard,
  Building2,
} from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { NAV_GROUPS } from "./nav-config";
import { cn } from "@/lib/utils";

type CommandPaletteContextValue = {
  open: boolean;
  setOpen: (open: boolean) => void;
  toggle: () => void;
};

const CommandPaletteContext =
  React.createContext<CommandPaletteContextValue | null>(null);

export function useCommandPalette() {
  const ctx = React.useContext(CommandPaletteContext);
  if (!ctx) {
    throw new Error(
      "useCommandPalette must be used within CommandPaletteProvider",
    );
  }
  return ctx;
}

export function CommandPaletteProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [open, setOpen] = React.useState(false);
  const router = useRouter();

  const toggle = React.useCallback(() => setOpen((prev) => !prev), []);

  React.useEffect(() => {
    const down = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        setOpen((prev) => !prev);
      }
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);

  const navigate = (url: string) => {
    setOpen(false);
    router.push(url);
  };

  return (
    <CommandPaletteContext.Provider value={{ open, setOpen, toggle }}>
      {children}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          data-dashboard-portal=""
          className="overflow-hidden border-border bg-popover p-0 text-popover-foreground shadow-2xl sm:max-w-[540px] [&>button]:hidden"
        >
          <DialogTitle className="sr-only">Command palette</DialogTitle>
          <Command className="flex h-full w-full flex-col overflow-hidden rounded-lg bg-popover text-popover-foreground">
            <div className="flex items-center border-b border-border px-3">
              <Search className="mr-2 h-4 w-4 shrink-0 text-muted-foreground" />
              <Command.Input
                placeholder="Search pages, teams, settings..."
                className="flex h-11 w-full rounded-md bg-transparent py-3 text-sm text-foreground outline-none placeholder:text-muted-foreground"
              />
              <kbd className="hidden rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] font-medium text-muted-foreground sm:inline-block">
                ESC
              </kbd>
            </div>
            <Command.List className="max-h-[340px] overflow-y-auto p-1.5">
              <Command.Empty className="py-8 text-center text-sm text-muted-foreground">
                No matching pages found.
              </Command.Empty>

              <Command.Group
                heading="Quick Actions"
                className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-muted-foreground"
              >
                {[
                  { label: "Open Cloud Agent", url: "/agent", icon: Bot },
                  {
                    label: "Manage Organizations",
                    url: "/dashboard/organizations",
                    icon: Building2,
                  },
                  {
                    label: "Billing & Plan",
                    url: "/dashboard/billing",
                    icon: CreditCard,
                  },
                  {
                    label: "Account Settings",
                    url: "/dashboard/settings",
                    icon: Settings,
                  },
                  {
                    label: "Your Profile",
                    url: "/dashboard/profile",
                    icon: UserRound,
                  },
                ].map((action) => {
                  const Icon = action.icon;
                  return (
                    <Command.Item
                      key={action.url}
                      value={action.label}
                      onSelect={() => navigate(action.url)}
                      className="flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-foreground aria-selected:bg-accent aria-selected:text-accent-foreground"
                    >
                      <Icon className="h-4 w-4 text-muted-foreground" />
                      <span>{action.label}</span>
                    </Command.Item>
                  );
                })}
              </Command.Group>

              {NAV_GROUPS.map((group) => (
                <Command.Group
                  key={group.label}
                  heading={group.label}
                  className="mt-1 [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-muted-foreground"
                >
                  {group.items.flatMap((item) => {
                    const targets = item.items ? item.items : [item];
                    return targets
                      .filter((target) => !target.url.startsWith("#"))
                      .map((target) => {
                        const Icon = target.icon;
                        return (
                          <Command.Item
                            key={`${group.label}-${target.url}-${target.title}`}
                            value={`${group.label} ${item.title} ${target.title}`}
                            onSelect={() => navigate(target.url)}
                            className="flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-foreground aria-selected:bg-accent aria-selected:text-accent-foreground"
                          >
                            <Icon className="h-4 w-4 text-muted-foreground" />
                            <span className="flex-1 truncate">
                              {target.title}
                            </span>
                            {target.shortcut && (
                              <span className="flex items-center gap-0.5">
                                {target.shortcut.map((key) => (
                                  <kbd
                                    key={key}
                                    className="rounded border border-border bg-muted px-1 font-mono text-[10px] text-muted-foreground"
                                  >
                                    {key}
                                  </kbd>
                                ))}
                              </span>
                            )}
                          </Command.Item>
                        );
                      });
                  })}
                </Command.Group>
              ))}
            </Command.List>
          </Command>
        </DialogContent>
      </Dialog>
    </CommandPaletteContext.Provider>
  );
}

export function SearchTrigger({ className }: { className?: string }) {
  const { toggle } = useCommandPalette();
  const [isMac, setIsMac] = React.useState(true);

  React.useEffect(() => {
    setIsMac(/Mac|iPhone|iPad/.test(navigator.userAgent));
  }, []);

  return (
    <>
      <button
        type="button"
        onClick={toggle}
        className={cn(
          "hidden h-8 w-44 items-center gap-2 rounded-lg border border-input bg-card px-2.5 text-sm text-muted-foreground transition-colors hover:border-foreground/25 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:flex lg:w-56",
          className,
        )}
      >
        <Search className="h-3.5 w-3.5 shrink-0" />
        <span className="flex-1 truncate text-left text-[13px]">Search...</span>
        <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] font-medium text-muted-foreground">
          {isMac ? "⌘K" : "Ctrl K"}
        </kbd>
      </button>
      <button
        type="button"
        onClick={toggle}
        aria-label="Search dashboard"
        className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground sm:hidden"
      >
        <Search className="h-4 w-4" />
      </button>
    </>
  );
}
