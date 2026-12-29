"use client";

import { useState } from "react";
import Sidebar from "@/components/dashboard/sidebar";
import { Menu } from "lucide-react";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="min-h-screen bg-[#05070a] text-white">
      <Sidebar open={open} onClose={() => setOpen(false)} />
      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-white/5 bg-[#05070a]/80 backdrop-blur px-4 py-3">
          <button className="lg:hidden text-gray-300" onClick={() => setOpen(true)}>
            <Menu size={20} />
          </button>
          <span className="text-sm text-gray-400">Cortex.ai Dashboard</span>
        </header>
        <main className="p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}