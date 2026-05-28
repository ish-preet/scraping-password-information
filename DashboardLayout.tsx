"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard, Search, BarChart3, Layers, Globe2, Download,
  Settings, LogOut, Menu, X, RefreshCw, Bell, Sun, Moon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useTheme } from "@/hooks/useTheme";
import { SearchBar } from "@/components/dashboard/SearchBar";
import { ExportMenu } from "@/components/dashboard/ExportMenu";
import { NotificationBell } from "@/components/dashboard/NotificationBell";
import { usePostsStore } from "@/store/postsStore";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/posts", label: "Posts", icon: Search },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/clusters", label: "Clusters", icon: Layers },
  { href: "/regions", label: "Regions", icon: Globe2 },
  { href: "/export", label: "Export", icon: Download },
  { href: "/settings", label: "Settings", icon: Settings },
];

const PLATFORM_COLORS: Record<string, string> = {
  reddit: "#FF4500",
  twitter: "#1DA1F2",
  youtube: "#FF0000",
  linkedin: "#0A66C2",
  instagram: "#E1306C",
  facebook: "#1877F2",
  tiktok: "#000000",
  news: "#10B981",
};

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const pathname = usePathname();
  const { theme, toggleTheme } = useTheme();
  const { fetchPosts, filters } = usePostsStore();

  return (
    <div className={cn("flex h-screen overflow-hidden", theme === "dark" ? "dark" : "")}>
      {/* ── Sidebar ──────────────────────────────────────────────────────── */}
      <AnimatePresence mode="wait">
        {sidebarOpen && (
          <motion.aside
            initial={{ x: -280 }}
            animate={{ x: 0 }}
            exit={{ x: -280 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            className="fixed lg:relative z-30 w-[260px] h-full bg-gradient-to-b from-slate-900 to-slate-800 dark:from-slate-950 dark:to-slate-900 text-white flex flex-col shadow-2xl"
          >
            {/* Logo */}
            <div className="px-6 py-5 border-b border-white/10">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg">
                  <Globe2 className="w-5 h-5 text-white" />
                </div>
                <div>
                  <p className="font-bold text-sm tracking-wide">SocialIntel</p>
                  <p className="text-[10px] text-white/50">Passport Intelligence</p>
                </div>
              </div>
            </div>

            {/* Nav */}
            <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
              {NAV_ITEMS.map(({ href, label, icon: Icon }) => (
                <Link
                  key={href}
                  href={href}
                  className={cn(
                    "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all",
                    pathname === href
                      ? "bg-white/15 text-white shadow-sm"
                      : "text-white/60 hover:bg-white/8 hover:text-white"
                  )}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {label}
                </Link>
              ))}
            </nav>

            {/* Platform Indicators */}
            <div className="px-4 pb-4 border-t border-white/10 pt-4">
              <p className="text-[10px] text-white/40 uppercase tracking-widest mb-3">
                Active Sources
              </p>
              <div className="flex flex-wrap gap-2">
                {Object.entries(PLATFORM_COLORS).map(([platform, color]) => (
                  <div
                    key={platform}
                    className="flex items-center gap-1.5 text-[11px] text-white/60"
                  >
                    <span
                      className="w-2 h-2 rounded-full animate-pulse"
                      style={{ backgroundColor: color }}
                    />
                    {platform}
                  </div>
                ))}
              </div>
            </div>

            {/* User */}
            <div className="px-4 py-4 border-t border-white/10 flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-400 to-purple-500 flex items-center justify-center text-xs font-bold">
                A
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium text-white truncate">Admin User</p>
                <p className="text-[10px] text-white/40 truncate">admin@socialintel.io</p>
              </div>
              <LogOut className="w-4 h-4 text-white/30 hover:text-white cursor-pointer" />
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* ── Main Content ──────────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col overflow-hidden bg-slate-50 dark:bg-slate-900">
        {/* Topbar */}
        <header className="h-16 bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 flex items-center gap-4 px-4 lg:px-6 shadow-sm">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
          >
            {sidebarOpen ? (
              <X className="w-4 h-4 text-slate-600 dark:text-slate-300" />
            ) : (
              <Menu className="w-4 h-4 text-slate-600 dark:text-slate-300" />
            )}
          </button>

          <SearchBar />

          <div className="ml-auto flex items-center gap-2">
            <button
              onClick={() => fetchPosts(filters)}
              className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
              title="Refresh"
            >
              <RefreshCw className="w-4 h-4 text-slate-600 dark:text-slate-300" />
            </button>

            <NotificationBell />
            <ExportMenu />

            <button
              onClick={toggleTheme}
              className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
            >
              {theme === "dark" ? (
                <Sun className="w-4 h-4 text-slate-600 dark:text-slate-300" />
              ) : (
                <Moon className="w-4 h-4 text-slate-600 dark:text-slate-300" />
              )}
            </button>
          </div>
        </header>

        {/* Page */}
        <main className="flex-1 overflow-y-auto p-4 lg:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
