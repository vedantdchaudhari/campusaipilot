"use client";

import { useState } from "react";
import {
  ArrowRight,
  Bookmark,
  CheckSquare,
  Clock,
  Compass,
  Eye,
  History,
  ShieldAlert,
  Sparkles,
  Trophy,
} from "lucide-react";
import { computeDeadlineUrgency, sortDeadlinesNearest } from "@/lib/deadlineUtils";
import { ResetButton } from "./ResetButton";
import type {
  AuditResult,
  DeadlineItem,
  HackathonEvent,
  MainTab,
  OpportunityItem,
  RecentlyViewedItem,
} from "@/lib/types";

interface DashboardViewProps {
  savedHackathons: HackathonEvent[];
  savedOpportunities: OpportunityItem[];
  deadlines: DeadlineItem[];
  auditHistory: AuditResult[];
  recentlyViewed: RecentlyViewedItem[];
  onNavigateTab: (tab: MainTab) => void;
  onOpenAudit: (audit: AuditResult) => void;
}

type DashboardFocus = "all" | "deadlines" | "audits" | "recent";

export function DashboardView({
  savedHackathons,
  savedOpportunities,
  deadlines,
  auditHistory,
  recentlyViewed,
  onNavigateTab,
  onOpenAudit,
}: DashboardViewProps) {
  const [focusFilter, setFocusFilter] = useState<DashboardFocus>("all");

  const pendingDeadlineTasks = deadlines.filter((d) => !d.completed).length;
  const unresolvedChecklistTasks = auditHistory.reduce(
    (sum, a) => sum + a.checklist.filter((t) => !t.completed).length,
    0
  );
  const totalPendingTasks = pendingDeadlineTasks + unresolvedChecklistTasks;

  const upcomingDeadlines = sortDeadlinesNearest(
    deadlines.filter((d) => !d.completed)
  ).slice(0, 5);

  const recentAudits = auditHistory.slice(0, 4);
  const recentViewed = recentlyViewed.slice(0, 5);

  const statCards = [
    {
      label: "Saved Hackathons",
      value: savedHackathons.length,
      tab: "hackSearch" as MainTab,
      accent: "text-amber-400 border-amber-500/30 bg-amber-500/10",
      Icon: Trophy,
    },
    {
      label: "Saved Opportunities",
      value: savedOpportunities.length,
      tab: "opportunities" as MainTab,
      accent: "text-emerald-400 border-emerald-500/30 bg-emerald-500/10",
      Icon: Sparkles,
    },
    {
      label: "Pending Tasks",
      value: totalPendingTasks,
      sub: `${pendingDeadlineTasks} deadlines · ${unresolvedChecklistTasks} rule fixes`,
      tab: "deadlines" as MainTab,
      accent: "text-indigo-400 border-indigo-500/30 bg-indigo-500/10",
      Icon: CheckSquare,
    },
    {
      label: "Rule Audits Run",
      value: auditHistory.length,
      tab: "history" as MainTab,
      accent: "text-sky-400 border-sky-500/30 bg-sky-500/10",
      Icon: History,
    },
  ];

  const quickActions: Array<{
    label: string;
    desc: string;
    tab: MainTab;
    Icon: typeof ShieldAlert;
  }> = [
    { label: "Rule Checker", desc: "RuleTrap compliance audit", tab: "ruleChecker", Icon: ShieldAlert },
    { label: "Hack Search", desc: "City & online hackathons", tab: "hackSearch", Icon: Compass },
    { label: "Opportunities", desc: "Internships, scholarships & more", tab: "opportunities", Icon: Sparkles },
    { label: "Deadline Radar", desc: "Track dates & calendar", tab: "deadlines", Icon: Clock },
    { label: "Saved Items", desc: "Bookmarked collection", tab: "saved", Icon: Bookmark },
    { label: "Audit History", desc: "Reopen & download reports", tab: "history", Icon: History },
  ];

  const handleResetDashboard = () => {
    setFocusFilter("all");
  };

  return (
    <div className="space-y-6">
      {/* Hero Summary */}
      <section className="rounded-xl border border-[#C5CDE6] dark:border-[#292E47] bg-[#FFFFFF] dark:bg-[#1A1E32] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-300">
            Student Overview
          </span>
          <h2 className="text-xl sm:text-2xl font-bold text-[#1E243B] dark:text-[#C0CAF5] mt-2">
            CampusPilot AI Workspace
          </h2>
          <p className="text-xs sm:text-sm text-[#586182] dark:text-[#7882A6] mt-1">
            Live metrics calculated strictly from your saved hackathons, opportunities, deadlines, and RuleTrap audits stored in this browser.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <ResetButton onReset={handleResetDashboard} />

          <button
            type="button"
            onClick={() => onNavigateTab("ruleChecker")}
            className="inline-flex items-center gap-2 rounded-lg bg-[#3B5BDB] dark:bg-[#7AA2F7] px-4 py-2 text-xs sm:text-sm font-bold text-white dark:text-[#131624] hover:opacity-95 transition-all cursor-pointer"
          >
            <ShieldAlert className="h-4 w-4" />
            <span>Open RuleTrap Checker</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>

      {/* Real-Data Metric Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map(({ label, value, sub, tab, accent, Icon }) => (
          <button
            key={label}
            type="button"
            onClick={() => onNavigateTab(tab)}
            className="text-left rounded-xl border border-[#C5CDE6] dark:border-[#292E47] bg-[#FFFFFF] dark:bg-[#1A1E32] p-4 hover:border-[#3B5BDB] dark:hover:border-[#7AA2F7] transition-all cursor-pointer"
          >
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="font-mono text-[11px] uppercase tracking-wider text-[#586182] dark:text-[#7882A6]">
                {label}
              </span>
              <span className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border ${accent}`}>
                <Icon className="h-4 w-4" />
              </span>
            </div>
            <div className="font-mono text-3xl font-extrabold text-[#1E243B] dark:text-[#C0CAF5]">
              {value}
            </div>
            {sub && (
              <div className="font-mono text-[10px] text-[#586182] dark:text-[#7882A6] mt-1">
                {sub}
              </div>
            )}
          </button>
        ))}
      </section>

      {/* Quick Actions */}
      <section className="space-y-2.5">
        <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-[#586182] dark:text-[#7882A6]">
          Quick Module Navigation
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {quickActions.map(({ label, desc, tab, Icon }) => (
            <button
              key={tab}
              type="button"
              onClick={() => onNavigateTab(tab)}
              className="rounded-xl border border-[#C5CDE6] dark:border-[#292E47] bg-white/90 dark:bg-[#1A1E32]/90 p-3 text-left hover:border-emerald-500/50 transition-all cursor-pointer space-y-1.5"
            >
              <Icon className="h-4 w-4 text-emerald-500" />
              <div className="text-xs font-bold text-[#1E243B] dark:text-[#C0CAF5]">
                {label}
              </div>
              <div className="text-[10px] text-[#586182] dark:text-[#7882A6] line-clamp-1">
                {desc}
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Dashboard View Filter */}
      <section className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-mono text-[10px] uppercase tracking-wider text-[#586182] mr-1">
            Dashboard Focus:
          </span>
          {(
            [
              { key: "all", label: "All Panels" },
              { key: "deadlines", label: "Upcoming Deadlines" },
              { key: "audits", label: "Recent Audits" },
              { key: "recent", label: "Recently Viewed" },
            ] as const
          ).map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setFocusFilter(f.key)}
              className={`rounded-md border px-2.5 py-1 font-mono text-[11px] font-medium cursor-pointer ${
                focusFilter === f.key
                  ? "border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                  : "border-[#C5CDE6] dark:border-[#292E47] text-[#586182] dark:text-[#C0CAF5] hover:bg-[#DCE2F2] dark:hover:bg-[#292E47]"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </section>

      {/* 3-Column Live Activity Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {(focusFilter === "all" || focusFilter === "deadlines") && (
          <div className="rounded-xl border border-[#C5CDE6] dark:border-[#292E47] bg-white/95 dark:bg-[#1A1E32]/90 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-amber-500" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#1E243B] dark:text-[#C0CAF5]">
                  Upcoming Deadlines
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab("deadlines")}
                className="font-mono text-[10px] text-sky-500 hover:underline cursor-pointer"
              >
                Manage →
              </button>
            </div>
            {upcomingDeadlines.length === 0 ? (
              <p className="text-xs text-[#586182] dark:text-[#7882A6]">
                No active deadlines logged yet. Add tasks or sync saved items in Deadline Radar.
              </p>
            ) : (
              <div className="space-y-2">
                {upcomingDeadlines.map((d) => {
                  const u = computeDeadlineUrgency(d.dueDateIso, d.completed);
                  return (
                    <div
                      key={d.id}
                      className="rounded-lg border border-[#C5CDE6] dark:border-[#292E47] bg-[#E6EAF5] dark:bg-[#131624] p-2.5 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          {d.isDemo && (
                            <span className="shrink-0 rounded border border-[#7048E8]/40 dark:border-[#BB9AF7]/45 bg-[#7048E8]/10 dark:bg-[#BB9AF7]/15 px-1 py-0.2 font-mono text-[9px] font-bold text-[#7048E8] dark:text-[#BB9AF7]">
                              DEMO
                            </span>
                          )}
                          <span className="text-xs font-semibold text-[#1E243B] dark:text-[#C0CAF5] truncate">
                            {d.title}
                          </span>
                        </div>
                        <div className="font-mono text-[10px] text-[#586182] dark:text-[#7882A6]">
                          {d.category} • {new Date(d.dueDateIso).toLocaleDateString()}
                        </div>
                      </div>
                      <span className="shrink-0 rounded border border-amber-500/40 bg-amber-500/10 px-1.5 py-0.5 font-mono text-[9px] font-bold text-amber-600 dark:text-amber-300">
                        {u.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {(focusFilter === "all" || focusFilter === "audits") && (
          <div className="rounded-xl border border-[#C5CDE6] dark:border-[#292E47] bg-white/95 dark:bg-[#1A1E32]/90 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-indigo-400" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#1E243B] dark:text-[#C0CAF5]">
                  Recent Rule Audits
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab("history")}
                className="font-mono text-[10px] text-sky-500 hover:underline cursor-pointer"
              >
                View All →
              </button>
            </div>
            {recentAudits.length === 0 ? (
              <p className="text-xs text-[#586182] dark:text-[#7882A6]">
                No RuleTrap audits run yet. Check hackathon or ordinance rules in Rule Checker.
              </p>
            ) : (
              <div className="space-y-2">
                {recentAudits.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => onOpenAudit(a)}
                    className="w-full text-left rounded-lg border border-[#C5CDE6] dark:border-[#292E47] bg-[#E6EAF5] dark:bg-[#131624] p-2.5 hover:border-indigo-500/40 cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        {a.isDemo && (
                          <span className="shrink-0 rounded border border-[#7048E8]/40 dark:border-[#BB9AF7]/45 bg-[#7048E8]/10 dark:bg-[#BB9AF7]/15 px-1 font-mono text-[9px] font-bold text-[#7048E8] dark:text-[#BB9AF7]">
                            DEMO
                          </span>
                        )}
                        <span className="text-xs font-semibold text-[#1E243B] dark:text-[#C0CAF5] truncate">
                          {a.title}
                        </span>
                      </div>
                      <span className="font-mono text-[10px] font-bold text-[#586182] dark:text-[#7882A6] shrink-0">
                        {a.complianceScore}%
                      </span>
                    </div>
                    <div className="font-mono text-[10px] text-[#586182] mt-0.5">
                      {a.verdict} • {new Date(a.timestamp).toLocaleDateString()}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {(focusFilter === "all" || focusFilter === "recent") && (
          <div className="rounded-xl border border-[#C5CDE6] dark:border-[#292E47] bg-white/95 dark:bg-[#1A1E32]/90 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Eye className="h-4 w-4 text-emerald-500" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#1E243B] dark:text-[#C0CAF5]">
                  Recently Viewed
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab("opportunities")}
                className="font-mono text-[10px] text-sky-500 hover:underline cursor-pointer"
              >
                Explore →
              </button>
            </div>
            {recentViewed.length === 0 ? (
              <p className="text-xs text-[#586182] dark:text-[#7882A6]">
                Open details on any hackathon or opportunity to see your recent activity here.
              </p>
            ) : (
              <div className="space-y-2">
                {recentViewed.map((rv) => (
                  <div
                    key={`${rv.kind}-${rv.id}`}
                    className="rounded-lg border border-[#C5CDE6] dark:border-[#292E47] bg-[#E6EAF5] dark:bg-[#131624] p-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        {rv.isDemo && (
                          <span className="rounded border border-[#7048E8]/40 dark:border-[#BB9AF7]/45 bg-[#7048E8]/10 dark:bg-[#BB9AF7]/15 px-1 font-mono text-[9px] font-bold text-[#7048E8] dark:text-[#BB9AF7]">
                            DEMO
                          </span>
                        )}
                        <span className="font-mono text-[9px] uppercase text-[#0D9488] dark:text-[#73DACA] font-semibold">
                          {rv.kind}
                        </span>
                      </div>
                      <span className="font-mono text-[9px] text-[#586182]">
                        {new Date(rv.viewedAt).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                    <div className="text-xs font-semibold text-[#1E243B] dark:text-[#C0CAF5] truncate mt-0.5">
                      {rv.title}
                    </div>
                    <div className="text-[11px] text-[#586182] truncate">
                      {rv.subtitle}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
