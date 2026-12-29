"use client";

import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { PanelLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

const STORAGE_KEY = "dashboard-sidebar-open";
export const SIDEBAR_WIDTH = "16rem";
export const SIDEBAR_WIDTH_ICON = "3.25rem";

type SidebarContextValue = {
  open: boolean;
  setOpen: (open: boolean) => void;
  openMobile: boolean;
  setOpenMobile: (open: boolean) => void;
  isMobile: boolean;
  toggle: () => void;
  state: "expanded" | "collapsed";
};

const SidebarContext = React.createContext<SidebarContextValue | null>(null);

export function useSidebar() {
  const context = React.useContext(SidebarContext);
  if (!context) {
    throw new Error("useSidebar must be used inside <SidebarProvider>");
  }
  return context;
}

function useIsMobile() {
  const [isMobile, setIsMobile] = React.useState(false);

  React.useEffect(() => {
    const query = window.matchMedia("(max-width: 767px)");
    const onChange = () => setIsMobile(query.matches);
    onChange();
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  return isMobile;
}

export function SidebarProvider({
  defaultOpen = true,
  children,
}: {
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const isMobile = useIsMobile();
  const [open, setOpenState] = React.useState(defaultOpen);
  const [openMobile, setOpenMobile] = React.useState(false);

  React.useEffect(() => {
    if (window.localStorage.getItem(STORAGE_KEY) === "false")
      setOpenState(false);
  }, []);

  const setOpen = React.useCallback((next: boolean) => {
    setOpenState(next);
    window.localStorage.setItem(STORAGE_KEY, String(next));
  }, []);

  const toggle = React.useCallback(() => {
    if (isMobile) setOpenMobile((current) => !current);
    else setOpen(!open);
  }, [isMobile, open, setOpen]);

  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() === "b" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        toggle();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [toggle]);

  const value = React.useMemo<SidebarContextValue>(
    () => ({
      open,
      setOpen,
      openMobile,
      setOpenMobile,
      isMobile,
      toggle,
      state: open ? "expanded" : "collapsed",
    }),
    [open, setOpen, openMobile, isMobile, toggle],
  );

  return (
    <TooltipProvider delayDuration={200}>
      <SidebarContext.Provider value={value}>
        {children}
      </SidebarContext.Provider>
    </TooltipProvider>
  );
}

export function Sidebar({ children }: { children: React.ReactNode }) {
  const { isMobile, open, openMobile, setOpenMobile } = useSidebar();

  if (isMobile) {
    return (
      <Sheet open={openMobile} onOpenChange={setOpenMobile}>
        <SheetContent side="left" className="dark w-[18rem] border-r p-0">
          <SheetHeader className="sr-only">
            <SheetTitle>Navigation</SheetTitle>
            <SheetDescription>Dashboard navigation</SheetDescription>
          </SheetHeader>
          {children}
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <aside
      data-state={open ? "expanded" : "collapsed"}
      style={{ width: open ? SIDEBAR_WIDTH : SIDEBAR_WIDTH_ICON }}
      className="sticky top-0 flex h-screen shrink-0 flex-col overflow-hidden border-r border-border bg-surface transition-[width] duration-200 ease-linear"
    >
      {children}
    </aside>
  );
}

export function SidebarInset({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex min-h-screen min-w-0 flex-1 flex-col", className)}>
      {children}
    </div>
  );
}

export function SidebarTrigger({ className }: { className?: string }) {
  const { toggle } = useSidebar();
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="Toggle navigation"
      className={cn(
        "grid h-8 w-8 place-items-center rounded-md text-ink-secondary transition-colors hover:bg-surface-subtle hover:text-ink",
        className,
      )}
    >
      <PanelLeft className="h-4 w-4" />
    </button>
  );
}

export function SidebarHeader({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return <div className={cn("px-3 py-4", className)} {...props} />;
}

export function SidebarContent({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "cx-scroll flex-1 overflow-y-auto overflow-x-hidden px-3 pb-4",
        className,
      )}
      {...props}
    />
  );
}

export function SidebarFooter({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div className={cn("border-t border-border p-3", className)} {...props} />
  );
}

export function SidebarGroup({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return <div className={cn("mt-6 first:mt-2", className)} {...props} />;
}

export function SidebarGroupLabel({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "mb-1 px-2 text-[11px] font-medium uppercase tracking-[0.14em] text-ink-muted",
        className,
      )}
      {...props}
    />
  );
}

export function SidebarMenu({
  className,
  ...props
}: React.ComponentProps<"ul">) {
  return <ul className={cn("space-y-1", className)} {...props} />;
}

export function SidebarMenuItem({
  className,
  ...props
}: React.ComponentProps<"li">) {
  return <li className={cn("list-none", className)} {...props} />;
}

export function SidebarMenuButton({
  asChild,
  tooltip,
  isActive,
  className,
  children,
  ...props
}: React.ComponentProps<"button"> & {
  asChild?: boolean;
  tooltip?: string;
  isActive?: boolean;
}) {
  const { state, isMobile } = useSidebar();
  const Comp = asChild ? Slot : "button";

  const button = (
    <Comp
      data-active={isActive ? "true" : undefined}
      className={cn(
        "flex w-full items-center gap-3 overflow-hidden rounded-lg px-2.5 py-2.5 text-[14px] leading-none transition-colors",
        "text-ink-secondary hover:bg-surface-subtle hover:text-ink",
        "data-[active=true]:bg-surface-hover data-[active=true]:font-medium data-[active=true]:text-ink",
        "data-[active=true]:[&>svg]:text-brand",
        "[&>svg]:shrink-0 [&>svg]:text-ink-muted",
        state === "collapsed" && !isMobile && "justify-center px-0",
        className,
      )}
      {...props}
    >
      {children}
    </Comp>
  );

  if (!tooltip || state === "expanded" || isMobile) return button;

  return (
    <Tooltip>
      <TooltipTrigger asChild>{button}</TooltipTrigger>
      <TooltipContent side="right" className="dark">
        {tooltip}
      </TooltipContent>
    </Tooltip>
  );
}

export function SidebarMenuLabel({ children }: { children: React.ReactNode }) {
  const { state, isMobile } = useSidebar();
  if (state === "collapsed" && !isMobile) return null;
  return <span className="truncate">{children}</span>;
}
