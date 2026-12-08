"use client";

import {
  Bell,
  Bookmark,
  Clock,
  Compass,
  Eraser,
  History,
  LayoutDashboard,
  Moon,
  Presentation,
  ShieldAlert,
  Sparkles,
  Sun,
  User,
} from "lucide-react";
import { getProfileInitials, isProfileConnected } from "@/lib/reminderUtils";
import { ThemeMode } from "@/lib/storage";
import type { MainTab, StudentProfile } from "@/lib/types";

interface HeaderBarProps {
  activeTab: MainTab;
  onSelectTab: (tab: MainTab) => void;
  savedCount: number;
  pendingDeadlinesCount: number;
  historyCount: number;
  theme: ThemeMode;
  onToggleTheme: () => void;
  offlineMode: boolean;
  onToggleOfflineMode: () => void;
  aiAvailable: boolean;
  aiProvider: string | null;
  demoActive: boolean;
  onLoadDemoData: () => void;
  onClearDemoData: () => void;
  profile: StudentProfile;
  urgentReminderCount: number;
  onOpenProfileDrawer: () => void;
}

function CampusPilotLogo() {
  return (
    <div className="relative flex h-10 w-10 items-center justify-center shrink-0">
      <svg
        viewBox="0 0 44 44"
        className="relative h-10 w-10"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="cpTokyoGrad" x1="6" y1="4" x2="38" y2="40" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#7AA2F7" />
            <stop offset="55%" stopColor="#BB9AF7" />
            <stop offset="100%" stopColor="#73DACA" />
          </linearGradient>
        </defs>
        <path
          d="M22 3L37 9.2V20.5C37 30.1 30.6 37.8 22 41C13.4 37.8 7 30.1 7 20.5V9.2L22 3Z"
          className="fill-[#1E243B] dark:fill-[#1A1E32]"
          stroke="url(#cpTokyoGrad)"
          strokeWidth="2"
        />
        <circle cx="22" cy="21" r="9.5" stroke="#7AA2F7" strokeOpacity="0.4" strokeWidth="1" />
        <circle cx="22" cy="21" r="5" stroke="#BB9AF7" strokeOpacity="0.45" strokeWidth="1" />
        <g className="animate-radar-sweep" style={{ transformOrigin: "22px 21px" }}>
          <path
            d="M22 21L22 11.5A9.5 9.5 0 0 1 30.2 16.2Z"
            fill="#7AA2F7"
            fillOpacity="0.32"
          />
          <line x1="22" y1="21" x2="22" y2="11.5" stroke="#7AA2F7" strokeWidth="1.4" strokeLinecap="round" />
        </g>
        <circle cx="22" cy="21" r="1.8" fill="#73DACA" />
      </svg>
    </div>
  );
}

export function HeaderBar({
  activeTab,
  onSelectTab,
  savedCount,
  pendingDeadlinesCount,
  historyCount,
  theme,
  onToggleTheme,
  offlineMode,
  onToggleOfflineMode,
  aiAvailable,
  aiProvider,
  demoActive,
  onLoadDemoData,
  onClearDemoData,
  profile,
  urgentReminderCount,
  onOpenProfileDrawer,
}: HeaderBarProps) {
  const isHybridAi = !offlineMode && aiAvailable;
  const initials = getProfileInitials(profile.fullName);
  const profileConnected = isProfileConnected(profile);

  const navItems: Array<{
    id: MainTab;
    label: string;
    Icon: typeof LayoutDashboard;
    badge?: number;
  }> = [
    { id: "dashboard", label: "Dashboard", Icon: LayoutDashboard },
    { id: "ruleChecker", label: "Rule Checker", Icon: ShieldAlert },
    { id: "hackSearch", label: "Hack Search", Icon: Compass },
    { id: "opportunities", label: "Opportunities", Icon: Sparkles },
    {
      id: "deadlines",
      label: "Deadline Radar",
      Icon: Clock,
      badge: pendingDeadlinesCount > 0 ? pendingDeadlinesCount : undefined,
    },
    {
      id: "saved",
      label: "Saved Items",
      Icon: Bookmark,
      badge: savedCount > 0 ? savedCount : undefined,
    },
    {
      id: "history",
      label: "Audit History",
      Icon: History,
      badge: historyCount > 0 ? historyCount : undefined,
    },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-[#C5CDE6] dark:border-[#292E47] bg-[#FFFFFF]/90 dark:bg-[#131624]/92 backdrop-blur-xl">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 pt-3 pb-2 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onSelectTab("dashboard")}
            className="flex items-center gap-3 text-left cursor-pointer"
          >
            <CampusPilotLogo />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-bold tracking-tight text-[#1E243B] dark:text-[#C0CAF5]">
                  CampusPilot AI
                </h1>
                <span className="hidden sm:inline-flex items-center gap-1 rounded-full border border-[#7048E8]/30 dark:border-[#BB9AF7]/35 bg-[#7048E8]/10 dark:bg-[#BB9AF7]/12 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#7048E8] dark:text-[#BB9AF7]">
                  Tokyo Night
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-[#586182] dark:text-[#7882A6]">
                Discover Opportunities. Verify Requirements. Shape Your Future.
              </p>
            </div>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            {demoActive ? (
              <div className="inline-flex items-center gap-1.5">
                <span className="hidden md:inline-flex items-center gap-1 rounded-full border border-[#7048E8]/35 dark:border-[#BB9AF7]/40 bg-[#7048E8]/10 dark:bg-[#BB9AF7]/15 px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-[#7048E8] dark:text-[#BB9AF7]">
                  Demo Active
                </span>
                <button
                  type="button"
                  onClick={onClearDemoData}
                  title="Remove all [DEMO SAMPLE] items while keeping your own data"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E11D48]/40 dark:border-[#F7768E]/45 bg-[#FDA4AF]/20 dark:bg-[#F7768E]/15 px-2.5 py-1.5 text-xs font-semibold text-[#E11D48] dark:text-[#F7768E] hover:opacity-90 transition-all cursor-pointer"
                >
                  <Eraser className="h-3.5 w-3.5" />
                  <span>Clear Demo</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onLoadDemoData}
                title="Populate all 7 tabs with clearly labeled [DEMO SAMPLE] data for presentation"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#3B5BDB]/40 dark:border-[#7AA2F7]/45 bg-[#3B5BDB]/10 dark:bg-[#7AA2F7]/15 px-2.5 py-1.5 text-xs font-semibold text-[#3B5BDB] dark:text-[#7AA2F7] hover:bg-[#3B5BDB]/18 dark:hover:bg-[#7AA2F7]/25 transition-all cursor-pointer"
              >
                <Presentation className="h-3.5 w-3.5" />
                <span>Load Demo Data</span>
              </button>
            )}

            <button
              type="button"
              onClick={onToggleOfflineMode}
              title={
                aiAvailable
                  ? `Switch between Local Rule Engine and Hybrid AI (${aiProvider?.toUpperCase()})`
                  : "Local Rule Engine Active — works 100% offline with zero API keys."
              }
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                isHybridAi
                  ? "border-[#7048E8]/50 dark:border-[#BB9AF7]/50 bg-[#7048E8]/12 dark:bg-[#BB9AF7]/15 text-[#7048E8] dark:text-[#BB9AF7]"
                  : "border-[#0D9488]/35 dark:border-[#73DACA]/40 bg-[#5EEAD4]/25 dark:bg-[#73DACA]/15 text-[#0D9488] dark:text-[#73DACA]"
              }`}
            >
              <span className="font-mono text-[11px]">
                {isHybridAi
                  ? `✨ Hybrid AI (${aiProvider?.toUpperCase()})`
                  : "⚡ Local Rule Engine Active"}
              </span>
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Toggle color theme"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#C5CDE6] dark:border-[#292E47] bg-[#FFFFFF] dark:bg-[#1A1E32] text-[#1E243B] dark:text-[#C0CAF5] hover:border-[#3B5BDB] dark:hover:border-[#7AA2F7] transition-colors cursor-pointer"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>

            <button
              type="button"
              onClick={onOpenProfileDrawer}
              aria-label="Open urgent reminders"
              title={
                urgentReminderCount > 0
                  ? `${urgentReminderCount} urgent deadline reminder${urgentReminderCount === 1 ? "" : "s"}`
                  : "Notification Center"
              }
              className="relative inline-flex h-[38px] w-[38px] items-center justify-center rounded-full border border-[#C5CDE6] dark:border-[#292E47] bg-[#FFFFFF] dark:bg-[#1A1E32] text-[#1E243B] dark:text-[#C0CAF5] hover:ring-2 hover:ring-[#3B5BDB]/40 dark:hover:ring-[#7AA2F7]/45 transition-all cursor-pointer shrink-0"
            >
              <Bell className="h-4 w-4" />
              {urgentReminderCount > 0 && (
                <span className="absolute -top-1 -right-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#E11D48] dark:bg-[#F7768E] px-1 font-mono text-[9px] font-bold text-white dark:text-[#131624]">
                  {urgentReminderCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenProfileDrawer}
              aria-label="Open Student Profile & Multi-Channel Reminders"
              title={
                profileConnected
                  ? `${profile.fullName.trim() || "Student Profile"} — Reminder channels connected`
                  : "Connect Gmail & Reminder Channels"
              }
              className="relative inline-flex h-[38px] w-[38px] items-center justify-center rounded-full border border-[#C5CDE6] dark:border-[#292E47] bg-[#3B5BDB]/12 dark:bg-[#7AA2F7]/15 font-mono text-xs font-bold text-[#3B5BDB] dark:text-[#7AA2F7] hover:ring-2 hover:ring-[#3B5BDB] dark:hover:ring-[#7AA2F7] transition-all cursor-pointer shrink-0"
            >
              {initials ? (
                <span>{initials}</span>
              ) : (
                <User className="h-4 w-4" />
              )}
              <span
                className={`absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-[#FFFFFF] dark:border-[#131624] ${
                  profileConnected
                    ? "bg-[#0D9488] dark:bg-[#73DACA]"
                    : "bg-[#B45309] dark:bg-[#E0AF68]"
                }`}
              />
            </button>
          </div>
        </div>

        {/* 7 Independent Navigation Tabs */}
        <nav
          aria-label="Main Navigation"
          className="flex items-center gap-1 overflow-x-auto pb-1 no-scrollbar"
        >
          {navItems.map(({ id, label, Icon, badge }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectTab(id)}
                aria-current={active ? "page" : undefined}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-all cursor-pointer shrink-0 ${
                  active
                    ? "border-[#3B5BDB]/40 dark:border-[#7AA2F7]/50 bg-[#3B5BDB]/10 dark:bg-[#7AA2F7]/15 text-[#3B5BDB] dark:text-[#7AA2F7]"
                    : "border-transparent text-[#586182] dark:text-[#7882A6] hover:bg-[#DCE2F2] dark:hover:bg-[#1A1E32] hover:text-[#1E243B] dark:hover:text-[#C0CAF5]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{label}</span>
                {badge !== undefined && (
                  <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#C5CDE6] dark:bg-[#292E47] px-1 font-mono text-[10px] text-[#1E243B] dark:text-[#C0CAF5]">
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
