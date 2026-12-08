"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ShieldCheck, X } from "lucide-react";
import { collectValidDeadlinesFromSaved, normalizeDateKey } from "@/lib/deadlineUtils";
import { buildRuleTrapTextFromHackathon } from "@/lib/hackSearch";
import { DEMO_PRESETS } from "@/lib/presets";
import {
  buildPersonalizedHeadline,
  evaluateUrgentDeadlines,
  isProfileConnected,
  isValidEmail,
} from "@/lib/reminderUtils";
import {
  DEMO_DEADLINES,
  DEMO_HACKATHONS,
  DEMO_OPPORTUNITIES,
  DEMO_RECENTLY_VIEWED,
  buildDemoAuditHistory,
} from "@/lib/sampleData";
import {
  DEFAULT_STUDENT_PROFILE,
  ThemeMode,
  clearUserProfile,
  loadAuditHistory,
  loadBrowserNotifiedLog,
  loadDeadlines,
  loadDemoModePreference,
  loadInterestNotes,
  loadOfflineModePreference,
  loadRecentlyViewed,
  loadSavedHackathons,
  loadSavedOpportunities,
  loadThemePreference,
  loadUserProfile,
  saveAuditHistory,
  saveBrowserNotifiedLog,
  saveDeadlines,
  saveDemoModePreference,
  saveInterestNotes,
  saveOfflineModePreference,
  saveRecentlyViewed,
  saveSavedHackathons,
  saveSavedOpportunities,
  saveThemePreference,
  saveUserProfile,
} from "@/lib/storage";
import { runDeterministicAudit } from "@/lib/trapScanner";
import type {
  AuditResult,
  DeadlineItem,
  DemoPreset,
  HackathonEvent,
  HackathonInterestNote,
  MainTab,
  OpportunityItem,
  RecentlyViewedItem,
  StudentProfile,
} from "@/lib/types";
import { AuditHistoryView } from "./AuditHistoryView";
import { CrossCheckMatrix } from "./CrossCheckMatrix";
import { DashboardView } from "./DashboardView";
import { DeadlineRadarView } from "./DeadlineRadarView";
import { DemoPresetsBar } from "./DemoPresetsBar";
import { DualInputWorkspace } from "./DualInputWorkspace";
import { EmptyStateIllustration } from "./EmptyStateIllustration";
import { FixPlanChecklist } from "./FixPlanChecklist";
import { HackSearchView } from "./HackSearchView";
import { HeaderBar } from "./HeaderBar";
import { OpportunitiesView } from "./OpportunitiesView";
import { ProfileDrawer } from "./ProfileDrawer";
import { SavedItemsView } from "./SavedItemsView";
import { TrapAnatomyBanner } from "./TrapAnatomyBanner";
import { VerdictBanner } from "./VerdictBanner";

export function RuleTrapApp() {
  const [activeTab, setActiveTab] = useState<MainTab>("dashboard");
  const [theme, setTheme] = useState<ThemeMode>("dark");
  const [offlineMode, setOfflineMode] = useState<boolean>(false);
  const [aiAvailable, setAiAvailable] = useState<boolean>(false);
  const [aiProvider, setAiProvider] = useState<string | null>(null);

  // RuleTrap Rule Checker state
  const [officialRules, setOfficialRules] = useState<string>("");
  const [currentStatus, setCurrentStatus] = useState<string>("");
  const [activePresetId, setActivePresetId] = useState<string | null>(null);
  const [activePresetTitle, setActivePresetTitle] = useState<string | undefined>(
    undefined
  );
  const [bridgeNotice, setBridgeNotice] = useState<string | null>(null);
  const [activeAudit, setActiveAudit] = useState<AuditResult | null>(null);
  const [history, setHistory] = useState<AuditResult[]>([]);
  const [isAuditing, setIsAuditing] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // CampusPilot Saved & Personal Radar state
  const [savedHackathons, setSavedHackathons] = useState<HackathonEvent[]>([]);
  const [interestNotes, setInterestNotes] = useState<HackathonInterestNote[]>([]);
  const [savedOpportunities, setSavedOpportunities] = useState<OpportunityItem[]>([]);
  const [deadlines, setDeadlines] = useState<DeadlineItem[]>([]);
  const [recentlyViewed, setRecentlyViewed] = useState<RecentlyViewedItem[]>([]);
  const [demoMode, setDemoMode] = useState<boolean>(false);
  const [userProfile, setUserProfile] = useState<StudentProfile>(
    DEFAULT_STUDENT_PROFILE
  );
  const [profileDrawerOpen, setProfileDrawerOpen] = useState<boolean>(false);
  const [serverEmailConfigured, setServerEmailConfigured] = useState<boolean>(false);
  const [serverEmailProvider, setServerEmailProvider] = useState<string | null>(
    null
  );
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const resultsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const savedTheme = loadThemePreference();
    setTheme(savedTheme);
    document.documentElement.classList.toggle("dark", savedTheme === "dark");

    setOfflineMode(loadOfflineModePreference());
    setHistory(loadAuditHistory());
    setSavedHackathons(loadSavedHackathons());
    setInterestNotes(loadInterestNotes());
    setSavedOpportunities(loadSavedOpportunities());
    setDeadlines(loadDeadlines());
    setRecentlyViewed(loadRecentlyViewed());
    setDemoMode(loadDemoModePreference());
    setUserProfile(loadUserProfile());

    fetch("/api/remind")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { serverEmailConfigured?: boolean; provider?: string | null } | null) => {
        if (data) {
          setServerEmailConfigured(Boolean(data.serverEmailConfigured));
          setServerEmailProvider(data.provider ?? null);
        }
      })
      .catch(() => {
        setServerEmailConfigured(false);
        setServerEmailProvider(null);
      });

    fetch("/api/ai")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { aiAvailable?: boolean; provider?: string | null } | null) => {
        if (data) {
          setAiAvailable(Boolean(data.aiAvailable));
          setAiProvider(data.provider ?? null);
        }
      })
      .catch(() => {
        setAiAvailable(false);
        setAiProvider(null);
      });
  }, []);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3200);
  };

  const handleToggleTheme = () => {
    const next: ThemeMode = theme === "dark" ? "light" : "dark";
    setTheme(next);
    saveThemePreference(next);
    document.documentElement.classList.toggle("dark", next === "dark");
  };

  const handleToggleOfflineMode = () => {
    const next = !offlineMode;
    setOfflineMode(next);
    saveOfflineModePreference(next);
  };

  // --- Presentation Demo Mode handlers ---
  const mergeUniqueById = <T extends { id: string }>(existing: T[], incoming: T[]): T[] => {
    const seen = new Set(existing.map((item) => item.id));
    const additions = incoming.filter((item) => !seen.has(item.id));
    return [...additions, ...existing];
  };

  const handleLoadDemoData = () => {
    setSavedHackathons((prev) => {
      const next = mergeUniqueById(prev, DEMO_HACKATHONS.slice(0, 2));
      saveSavedHackathons(next);
      return next;
    });
    setSavedOpportunities((prev) => {
      const next = mergeUniqueById(prev, DEMO_OPPORTUNITIES.slice(0, 2));
      saveSavedOpportunities(next);
      return next;
    });
    setDeadlines((prev) => {
      const next = mergeUniqueById(prev, DEMO_DEADLINES);
      saveDeadlines(next);
      return next;
    });
    setHistory((prev) => {
      const next = mergeUniqueById(prev, buildDemoAuditHistory());
      saveAuditHistory(next);
      return next;
    });
    setRecentlyViewed((prev) => {
      const next = mergeUniqueById(prev, DEMO_RECENTLY_VIEWED).slice(0, 12);
      saveRecentlyViewed(next);
      return next;
    });
    setDemoMode(true);
    saveDemoModePreference(true);
    showToast("Presentation demo data loaded across all 7 tabs.");
  };

  const handleLoadDemoDeadlines = (): number => {
    let addedCount = 0;
    setDeadlines((prev) => {
      const seen = new Set(prev.map((d) => d.id));
      const additions = DEMO_DEADLINES.filter((d) => !seen.has(d.id));
      addedCount = additions.length;
      if (additions.length === 0) return prev;
      const next = [...additions, ...prev];
      saveDeadlines(next);
      return next;
    });
    return addedCount;
  };

  const handleClearDemoData = () => {
    setSavedHackathons((prev) => {
      const next = prev.filter((item) => !item.isDemo);
      saveSavedHackathons(next);
      return next;
    });
    setSavedOpportunities((prev) => {
      const next = prev.filter((item) => !item.isDemo);
      saveSavedOpportunities(next);
      return next;
    });
    setDeadlines((prev) => {
      const next = prev.filter((item) => !item.isDemo);
      saveDeadlines(next);
      return next;
    });
    setHistory((prev) => {
      const next = prev.filter((item) => !item.isDemo);
      saveAuditHistory(next);
      return next;
    });
    setRecentlyViewed((prev) => {
      const next = prev.filter((item) => !item.isDemo);
      saveRecentlyViewed(next);
      return next;
    });
    if (activeAudit?.isDemo) {
      setActiveAudit(null);
    }
    setDemoMode(false);
    saveDemoModePreference(false);
    showToast("Demo sample data cleared.");
  };

  const hasAnyDemoItems =
    demoMode ||
    savedHackathons.some((h) => h.isDemo) ||
    savedOpportunities.some((o) => o.isDemo) ||
    deadlines.some((d) => d.isDemo) ||
    history.some((a) => a.isDemo) ||
    recentlyViewed.some((r) => r.isDemo);

  // --- Rule Checker handlers ---
  const handleSelectPreset = (preset: DemoPreset) => {
    setOfficialRules(preset.officialRules);
    setCurrentStatus(preset.currentStatus);
    setActivePresetId(preset.id);
    setActivePresetTitle(preset.title);
    setBridgeNotice(null);
    setErrorMsg(null);
  };

  const handleRulesChange = (val: string) => {
    setOfficialRules(val);
    setActivePresetId(null);
    setActivePresetTitle(undefined);
  };

  const handleStatusChange = (val: string) => {
    setCurrentStatus(val);
    setActivePresetId(null);
    setActivePresetTitle(undefined);
  };

  const handleResetRuleChecker = () => {
    setOfficialRules("");
    setCurrentStatus("");
    setActivePresetId(null);
    setActivePresetTitle(undefined);
    setActiveAudit(null);
    setBridgeNotice(null);
    setErrorMsg(null);
  };

  const persistNewAudit = (result: AuditResult) => {
    setActiveAudit(result);
    setHistory((prev) => {
      const updated = [result, ...prev].slice(0, 50);
      saveAuditHistory(updated);
      return updated;
    });
    setTimeout(() => {
      resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
  };

  const handleRunAudit = async () => {
    if (!officialRules.trim()) {
      setErrorMsg("Please paste Official Rules, upload a PDF, or select a [DEMO PRESET] first.");
      return;
    }

    setErrorMsg(null);
    setIsAuditing(true);

    try {
      let result: AuditResult;

      if (offlineMode || !aiAvailable) {
        result = runDeterministicAudit(
          officialRules,
          currentStatus,
          activePresetTitle
        );
      } else {
        try {
          const response = await fetch("/api/ai", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              action: "audit",
              officialRules,
              currentStatus,
              title: activePresetTitle,
              forceDeterministic: offlineMode,
            }),
          });
          if (!response.ok) {
            throw new Error(`API status ${response.status}`);
          }
          result = (await response.json()) as AuditResult;
        } catch {
          result = runDeterministicAudit(
            officialRules,
            currentStatus,
            activePresetTitle
          );
          result.fallbackNotice =
            "Hybrid AI request failed; seamlessly completed via Instant Rule Engine.";
        }
      }

      persistNewAudit(result);
    } finally {
      setIsAuditing(false);
    }
  };

  const handleToggleChecklistTask = (taskId: string) => {
    if (!activeAudit) return;

    const updatedAudit: AuditResult = {
      ...activeAudit,
      checklist: activeAudit.checklist.map((task) =>
        task.id === taskId ? { ...task, completed: !task.completed } : task
      ),
    };

    setActiveAudit(updatedAudit);
    setHistory((prev) => {
      const next = prev.map((item) =>
        item.id === updatedAudit.id ? updatedAudit : item
      );
      saveAuditHistory(next);
      return next;
    });
  };

  const handleOpenAudit = (audit: AuditResult) => {
    setActiveTab("ruleChecker");
    setOfficialRules(audit.officialRules);
    setCurrentStatus(audit.currentStatus);
    setActiveAudit(audit);
    const matchingPreset = DEMO_PRESETS.find((p) => p.title === audit.title);
    setActivePresetId(matchingPreset?.id ?? null);
    setActivePresetTitle(matchingPreset?.title);
    setBridgeNotice(null);
    setErrorMsg(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDeleteHistoryAudit = (auditId: string) => {
    setHistory((prev) => {
      const next = prev.filter((item) => item.id !== auditId);
      saveAuditHistory(next);
      return next;
    });
    if (activeAudit?.id === auditId) {
      setActiveAudit(null);
    }
  };

  const handleClearHistory = () => {
    setHistory([]);
    saveAuditHistory([]);
  };

  // --- Recently Viewed tracking ---
  const recordRecentlyViewed = (entry: Omit<RecentlyViewedItem, "viewedAt">) => {
    setRecentlyViewed((prev) => {
      const filtered = prev.filter(
        (x) => !(x.kind === entry.kind && x.id === entry.id)
      );
      const next = [
        { ...entry, viewedAt: new Date().toISOString() },
        ...filtered,
      ].slice(0, 12);
      saveRecentlyViewed(next);
      return next;
    });
  };

  // --- Saved items handlers ---
  const handleToggleSaveHackathon = (event: HackathonEvent) => {
    setSavedHackathons((prev) => {
      const exists = prev.some((e) => e.id === event.id);
      const next = exists
        ? prev.filter((e) => e.id !== event.id)
        : [event, ...prev];
      saveSavedHackathons(next);
      return next;
    });
  };

  const handleSaveInterestNote = (note: HackathonInterestNote) => {
    setInterestNotes((prev) => {
      const filtered = prev.filter((n) => n.eventId !== note.eventId);
      const next = [note, ...filtered];
      saveInterestNotes(next);
      return next;
    });
  };

  const handleToggleSaveOpportunity = (opp: OpportunityItem) => {
    setSavedOpportunities((prev) => {
      const exists = prev.some((o) => o.id === opp.id);
      const next = exists
        ? prev.filter((o) => o.id !== opp.id)
        : [opp, ...prev];
      saveSavedOpportunities(next);
      return next;
    });
  };

  // --- Deadline Radar handlers ---
  const addDeadlineRecord = (item: Omit<DeadlineItem, "id" | "createdAt">) => {
    if (
      item.sourceItemId &&
      deadlines.some((d) => d.sourceItemId === item.sourceItemId)
    ) {
      showToast(`"${item.title}" is already in Deadline Radar.`);
      return;
    }
    const created: DeadlineItem = {
      ...item,
      id: `dl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt: new Date().toISOString(),
    };
    setDeadlines((prev) => {
      const next = [created, ...prev];
      saveDeadlines(next);
      return next;
    });
    showToast(`Added "${item.title}" to Deadline Radar.`);
  };

  const handleUpdateDeadline = (updated: DeadlineItem) => {
    setDeadlines((prev) => {
      const next = prev.map((d) => (d.id === updated.id ? updated : d));
      saveDeadlines(next);
      return next;
    });
  };

  const handleDeleteDeadline = (id: string) => {
    setDeadlines((prev) => {
      const next = prev.filter((d) => d.id !== id);
      saveDeadlines(next);
      return next;
    });
  };

  const handleToggleDeadlineComplete = (id: string) => {
    setDeadlines((prev) => {
      const next = prev.map((d) =>
        d.id === id ? { ...d, completed: !d.completed } : d
      );
      saveDeadlines(next);
      return next;
    });
  };

  const handleSyncDeadlinesFromSaved = (): number => {
    const additions = collectValidDeadlinesFromSaved(
      savedHackathons,
      savedOpportunities,
      deadlines
    );
    if (additions.length > 0) {
      setDeadlines((prev) => {
        const next = [...additions, ...prev];
        saveDeadlines(next);
        return next;
      });
    }
    return additions.length;
  };

  // --- RuleTrap Bridges ---
  const handleSendHackathonToRuleTrap = (
    event: HackathonEvent,
    extraDetails?: string | null
  ) => {
    const generatedRules = buildRuleTrapTextFromHackathon(event, extraDetails);
    setOfficialRules(generatedRules);
    setActivePresetId(null);
    setActivePresetTitle(event.name);
    setActiveAudit(null);
    setErrorMsg(null);
    setBridgeNotice(
      `Loaded official constraints for "${event.name}" from Hack Search into RuleTrap Rule Checker. Enter your status on the right and click "Audit for Fine-Print Traps".`
    );
    setActiveTab("ruleChecker");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSendOpportunityToRuleTrap = (opp: OpportunityItem) => {
    const rulesLines = [
      `${opp.name.toUpperCase()} — OFFICIAL CONSTRAINTS (${opp.category.toUpperCase()})`,
      `1. Organizer: ${opp.organizer}`,
      `2. Mode & Location: ${opp.mode} (${opp.location})`,
      opp.importantDates ? `3. Important Dates: ${opp.importantDates}` : "",
      `4. Eligibility: ${opp.eligibility.join(", ")}`,
      opp.applicationUrl ? `5. Official Application Link: ${opp.applicationUrl}` : "",
    ].filter(Boolean);

    setOfficialRules(rulesLines.join("\n"));
    setActivePresetId(null);
    setActivePresetTitle(opp.name);
    setActiveAudit(null);
    setErrorMsg(null);
    setBridgeNotice(
      `Loaded requirements for "${opp.name}" into RuleTrap Rule Checker. Enter your status on the right and audit.`
    );
    setActiveTab("ruleChecker");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const urgentMatches = useMemo(
    () => evaluateUrgentDeadlines(deadlines, userProfile.leadTimeRules),
    [deadlines, userProfile.leadTimeRules]
  );

  const markDeadlineReminded = (deadlineId: string, sentAt: string) => {
    setDeadlines((prev) => {
      const next = prev.map((d) =>
        d.id === deadlineId ? { ...d, lastRemindedAt: sentAt } : d
      );
      saveDeadlines(next);
      return next;
    });
  };

  // Automatic Deadline Watcher: browser push + optional server Gmail alerts (deduped)
  useEffect(() => {
    if (!isProfileConnected(userProfile) || urgentMatches.length === 0) return;

    const todayKey = normalizeDateKey(new Date().toISOString());

    if (
      userProfile.leadTimeRules.browserPush &&
      typeof window !== "undefined" &&
      "Notification" in window &&
      Notification.permission === "granted"
    ) {
      const log = loadBrowserNotifiedLog();
      let changed = false;
      for (const match of urgentMatches.slice(0, 3)) {
        const key = `${match.deadline.id}|${todayKey}`;
        if (!log[key]) {
          try {
            new Notification("CampusPilot AI — Deadline Reminder", {
              body: buildPersonalizedHeadline(userProfile, match),
            });
            log[key] = new Date().toISOString();
            changed = true;
          } catch {
            // Ignore notification errors cleanly
          }
        }
      }
      if (changed) saveBrowserNotifiedLog(log);
    }

    if (serverEmailConfigured && isValidEmail(userProfile.gmail)) {
      for (const match of urgentMatches) {
        const lastKey = match.deadline.lastRemindedAt
          ? normalizeDateKey(match.deadline.lastRemindedAt)
          : null;
        if (lastKey === todayKey) continue;

        void fetch("/api/remind", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            to: userProfile.gmail.trim(),
            studentName: userProfile.fullName.trim() || "Student",
            deadlineTitle: match.deadline.title,
            category: match.deadline.category,
            dueDateIso: match.deadline.dueDateIso,
            timingLabel: match.timingLabel,
            notes: match.deadline.notes,
            officialUrl: match.deadline.officialUrl,
          }),
        })
          .then((r) => (r.ok ? r.json() : null))
          .then((res: { sent?: boolean; sentAt?: string } | null) => {
            if (res?.sent && res.sentAt) {
              markDeadlineReminded(match.deadline.id, res.sentAt);
            }
          })
          .catch(() => {
            // Silent fallback; 1-click dispatch remains available
          });
      }
    }
  }, [urgentMatches, userProfile, serverEmailConfigured]);

  const handleSaveUserProfile = (next: StudentProfile) => {
    setUserProfile(next);
    saveUserProfile(next);
  };

  const handleResetUserProfile = () => {
    setUserProfile(DEFAULT_STUDENT_PROFILE);
    clearUserProfile();
  };

  const allResolved = Boolean(
    activeAudit &&
      (activeAudit.checklist.length === 0 ||
        activeAudit.checklist.every((t) => t.completed))
  );

  const totalSavedCount = savedHackathons.length + savedOpportunities.length;
  const pendingDeadlinesCount = deadlines.filter((d) => !d.completed).length;

  return (
    <div className="relative min-h-screen flex flex-col overflow-x-hidden bg-[#E6EAF5] dark:bg-[#131624] text-[#1E243B] dark:text-[#C0CAF5]">
      {/* Subtle Tokyo Night Backdrop */}
      <div className="pointer-events-none fixed inset-0 -z-10 radar-dot-grid" />
      <div className="pointer-events-none fixed -top-40 left-1/4 -z-10 h-96 w-96 rounded-full bg-[#7AA2F7]/10 blur-3xl" />
      <div className="pointer-events-none fixed top-1/3 -right-32 -z-10 h-96 w-96 rounded-full bg-[#BB9AF7]/10 blur-3xl" />
      <div className="pointer-events-none fixed bottom-0 left-1/3 -z-10 h-80 w-80 rounded-full bg-[#73DACA]/8 blur-3xl" />

      <HeaderBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        savedCount={totalSavedCount}
        pendingDeadlinesCount={pendingDeadlinesCount}
        historyCount={history.length}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        offlineMode={offlineMode}
        onToggleOfflineMode={handleToggleOfflineMode}
        aiAvailable={aiAvailable}
        aiProvider={aiProvider}
        demoActive={hasAnyDemoItems}
        onLoadDemoData={handleLoadDemoData}
        onClearDemoData={handleClearDemoData}
        profile={userProfile}
        urgentReminderCount={urgentMatches.length}
        onOpenProfileDrawer={() => setProfileDrawerOpen(true)}
      />

      <ProfileDrawer
        open={profileDrawerOpen}
        onClose={() => setProfileDrawerOpen(false)}
        profile={userProfile}
        onSaveProfile={handleSaveUserProfile}
        onResetProfile={handleResetUserProfile}
        urgentMatches={urgentMatches}
        serverEmailConfigured={serverEmailConfigured}
        serverEmailProvider={serverEmailProvider}
        onServerEmailSent={markDeadlineReminded}
        onNotifyToast={showToast}
        onNavigateToDeadlines={() => setActiveTab("deadlines")}
      />

      {toastMsg && (
        <div className="fixed bottom-5 right-5 z-50 rounded-lg border border-emerald-500/50 bg-[#1A1E32]/95 px-4 py-2.5 font-mono text-xs font-semibold text-emerald-300 shadow-xl">
          {toastMsg}
        </div>
      )}

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 sm:px-6 py-5 space-y-5">
        {activeTab === "dashboard" && (
          <DashboardView
            savedHackathons={savedHackathons}
            savedOpportunities={savedOpportunities}
            deadlines={deadlines}
            auditHistory={history}
            recentlyViewed={recentlyViewed}
            onNavigateTab={setActiveTab}
            onOpenAudit={handleOpenAudit}
          />
        )}

        {activeTab === "ruleChecker" && (
          <>
            {bridgeNotice && (
              <div className="flex items-center justify-between gap-3 rounded-xl border border-indigo-500/40 bg-indigo-500/10 px-4 py-2.5 text-xs text-indigo-800 dark:text-indigo-200">
                <span>{bridgeNotice}</span>
                <button
                  type="button"
                  onClick={() => setBridgeNotice(null)}
                  aria-label="Dismiss notice"
                  className="rounded p-1 hover:bg-indigo-500/20 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            <TrapAnatomyBanner
              hasInputs={Boolean(officialRules.trim())}
              isAuditing={isAuditing}
              hasAudit={Boolean(activeAudit)}
              allResolved={allResolved}
            />

            <DemoPresetsBar
              activePresetId={activePresetId}
              onSelectPreset={handleSelectPreset}
            />

            <DualInputWorkspace
              officialRules={officialRules}
              currentStatus={currentStatus}
              onChangeRules={handleRulesChange}
              onChangeStatus={handleStatusChange}
              onClearAll={handleResetRuleChecker}
              onRunAudit={handleRunAudit}
              isAuditing={isAuditing}
            />

            {errorMsg && (
              <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-2.5 text-xs font-medium text-red-600 dark:text-red-400">
                {errorMsg}
              </div>
            )}

            {activeAudit ? (
              <div ref={resultsRef} className="space-y-5 pt-1">
                <VerdictBanner audit={activeAudit} />

                <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
                  <div className="xl:col-span-8">
                    <CrossCheckMatrix checks={activeAudit.checks} />
                  </div>
                  <div className="xl:col-span-4 xl:sticky xl:top-24">
                    <FixPlanChecklist
                      checklist={activeAudit.checklist}
                      onToggleTask={handleToggleChecklistTask}
                    />
                  </div>
                </div>
              </div>
            ) : (
              <section className="rounded-xl border border-dashed border-[#C5CDE6] dark:border-[#292E47] bg-[#FFFFFF]/80 dark:bg-[#1A1E32]/80 p-6 sm:p-8 text-center backdrop-blur-xs">
                <div className="mx-auto max-w-xl space-y-3">
                  <EmptyStateIllustration variant="radar" />
                  <h2 className="text-base font-semibold text-[#1E243B] dark:text-[#C0CAF5]">
                    RuleTrap Rule Checker Standing By
                  </h2>
                  <p className="text-xs sm:text-sm text-[#586182] dark:text-[#7882A6] leading-relaxed">
                    Pick a{" "}
                    <span className="font-mono font-semibold text-indigo-600 dark:text-indigo-400">
                      [DEMO PRESET]
                    </span>
                    , upload a PDF notice, import constraints from Hack Search or Opportunities, or paste any campus circular, then click{" "}
                    <span className="font-semibold text-[#1E243B] dark:text-[#C0CAF5]">
                      &ldquo;Audit for Fine-Print Traps&rdquo;
                    </span>
                    .
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-3 pt-2 text-[11px] font-mono text-[#586182] dark:text-[#7882A6]">
                    <span className="inline-flex items-center gap-1">
                      <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
                      PASS / FAIL / UNKNOWN Detection
                    </span>
                    <span>•</span>
                    <span>PDF &amp; Text Upload</span>
                    <span>•</span>
                    <span>Instant Rule Engine</span>
                  </div>
                </div>
              </section>
            )}
          </>
        )}

        {activeTab === "hackSearch" && (
          <HackSearchView
            demoMode={demoMode}
            onEnableDemoMode={() => {
              setDemoMode(true);
              saveDemoModePreference(true);
            }}
            savedEvents={savedHackathons}
            onToggleSave={handleToggleSaveHackathon}
            interestNotes={interestNotes}
            onSaveInterestNote={handleSaveInterestNote}
            onSendToRuleTrap={handleSendHackathonToRuleTrap}
            onAddDeadline={(ev) => {
              if (!ev.registrationDeadlineIso) return;
              addDeadlineRecord({
                title: `${ev.name} — Registration`,
                category: "Hackathons",
                dueDateIso: ev.registrationDeadlineIso,
                notes: `Organizer: ${ev.organizer}`,
                completed: false,
                sourceType: "SYNCED_SAVED_ITEM",
                sourceItemId: ev.id,
                officialUrl: ev.registrationUrl ?? ev.officialSourceUrl,
              });
            }}
            onRecordRecentlyViewed={(ev) =>
              recordRecentlyViewed({
                id: ev.id,
                kind: "Hackathon",
                title: ev.name,
                subtitle: `${ev.organizer} • ${ev.city}`,
                url: ev.registrationUrl ?? ev.officialSourceUrl,
              })
            }
          />
        )}

        {activeTab === "opportunities" && (
          <OpportunitiesView
            demoMode={demoMode}
            onEnableDemoMode={() => {
              setDemoMode(true);
              saveDemoModePreference(true);
            }}
            savedOpportunities={savedOpportunities}
            onToggleSaveOpportunity={handleToggleSaveOpportunity}
            onAddDeadlineFromOpportunity={(opp) => {
              if (!opp.deadlineIso) return;
              addDeadlineRecord({
                title: `${opp.name} (${opp.category})`,
                category:
                  opp.category === "Scholarships"
                    ? "Scholarships"
                    : opp.category === "Internships"
                      ? "Internships"
                      : "Personal Tasks",
                dueDateIso: opp.deadlineIso,
                notes: `Organizer: ${opp.organizer}`,
                completed: false,
                sourceType: "SYNCED_SAVED_ITEM",
                sourceItemId: opp.id,
                officialUrl: opp.applicationUrl ?? opp.officialSourceUrl,
              });
            }}
            onCheckOpportunityWithRuleTrap={handleSendOpportunityToRuleTrap}
            onRecordRecentlyViewed={(opp) =>
              recordRecentlyViewed({
                id: opp.id,
                kind: "Opportunity",
                title: opp.name,
                subtitle: `${opp.category} • ${opp.organizer}`,
                url: opp.applicationUrl ?? opp.officialSourceUrl,
              })
            }
          />
        )}

        {activeTab === "deadlines" && (
          <DeadlineRadarView
            deadlines={deadlines}
            onAddDeadline={addDeadlineRecord}
            onUpdateDeadline={handleUpdateDeadline}
            onDeleteDeadline={handleDeleteDeadline}
            onToggleComplete={handleToggleDeadlineComplete}
            onSyncFromSaved={handleSyncDeadlinesFromSaved}
            onLoadDemoDeadlines={handleLoadDemoDeadlines}
            profile={userProfile}
            urgentMatches={urgentMatches}
            serverEmailConfigured={serverEmailConfigured}
            onServerEmailSent={markDeadlineReminded}
            onNotifyToast={showToast}
            onOpenProfileDrawer={() => setProfileDrawerOpen(true)}
          />
        )}

        {activeTab === "saved" && (
          <SavedItemsView
            savedHackathons={savedHackathons}
            onRemoveHackathon={(id) => {
              const found = savedHackathons.find((h) => h.id === id);
              if (found) handleToggleSaveHackathon(found);
            }}
            onAddDeadlineFromHackathon={(ev) => {
              if (!ev.registrationDeadlineIso) return;
              addDeadlineRecord({
                title: `${ev.name} — Registration`,
                category: "Hackathons",
                dueDateIso: ev.registrationDeadlineIso,
                notes: `Organizer: ${ev.organizer}`,
                completed: false,
                sourceType: "SYNCED_SAVED_ITEM",
                sourceItemId: ev.id,
                officialUrl: ev.registrationUrl ?? ev.officialSourceUrl,
              });
            }}
            savedOpportunities={savedOpportunities}
            onRemoveOpportunity={(id) => {
              const found = savedOpportunities.find((o) => o.id === id);
              if (found) handleToggleSaveOpportunity(found);
            }}
            onAddDeadlineFromOpportunity={(opp) => {
              if (!opp.deadlineIso) return;
              addDeadlineRecord({
                title: `${opp.name} (${opp.category})`,
                category:
                  opp.category === "Scholarships"
                    ? "Scholarships"
                    : opp.category === "Internships"
                      ? "Internships"
                      : "Personal Tasks",
                dueDateIso: opp.deadlineIso,
                notes: `Organizer: ${opp.organizer}`,
                completed: false,
                sourceType: "SYNCED_SAVED_ITEM",
                sourceItemId: opp.id,
                officialUrl: opp.applicationUrl ?? opp.officialSourceUrl,
              });
            }}
          />
        )}

        {activeTab === "history" && (
          <AuditHistoryView
            history={history}
            onOpenAudit={handleOpenAudit}
            onDeleteAudit={handleDeleteHistoryAudit}
            onClearAll={handleClearHistory}
          />
        )}
      </main>

      <footer className="border-t border-[#C5CDE6] dark:border-[#292E47]/80 py-5 px-4 sm:px-6 text-center space-y-1.5">
        <p className="text-xs font-semibold text-[#1E243B] dark:text-[#C0CAF5]">
          Built with purpose by Vedant Chaudhari
        </p>
        <p className="text-xs text-[#586182] dark:text-[#7882A6]">
          CampusPilot AI — Discover Opportunities. Verify Requirements. Shape Your Future.
        </p>
        <p className="text-[11px] text-[#586182] dark:text-[#7882A6]">
          Privacy Notice: Saved items, deadlines, checklists, and audit history are stored locally in this browser via localStorage and are not automatically synchronized across devices.
        </p>
      </footer>
    </div>
  );
}
