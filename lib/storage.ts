import type {
  AuditResult,
  DeadlineItem,
  HackathonEvent,
  HackathonInterestNote,
  OpportunityItem,
  RecentlyViewedItem,
  StudentProfile,
} from "./types";

const HISTORY_STORAGE_KEY = "ruletrap_audit_history_v1";
const THEME_STORAGE_KEY = "ruletrap_theme_v1";
const OFFLINE_MODE_KEY = "ruletrap_offline_mode_v1";
const SAVED_HACKS_KEY = "ruletrap_saved_hackathons_v1";
const HACK_INTEREST_KEY = "ruletrap_hack_interest_notes_v1";
const SAVED_OPPS_KEY = "campuspilot_saved_opportunities_v1";
const DEADLINES_KEY = "campuspilot_deadlines_v1";
const RECENTLY_VIEWED_KEY = "campuspilot_recently_viewed_v1";
const DEMO_MODE_KEY = "campuspilot_demo_mode_v1";
const USER_PROFILE_KEY = "campuspilot_user_profile";
const BROWSER_NOTIFIED_KEY = "campuspilot_browser_notified_v1";

export const DEFAULT_STUDENT_PROFILE: StudentProfile = {
  fullName: "",
  collegeOrBranch: "",
  gmail: "",
  whatsapp: "",
  telegram: "",
  instagram: "",
  leadTimeRules: {
    remind24h: true,
    remind3h: true,
    alertOverdue: true,
    browserPush: false,
  },
};

export type ThemeMode = "dark" | "light";

function safeReadArray<T>(key: string): T[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function safeWriteArray<T>(key: string, items: T[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function loadAuditHistory(): AuditResult[] {
  return safeReadArray<AuditResult>(HISTORY_STORAGE_KEY);
}

export function saveAuditHistory(history: AuditResult[]): void {
  safeWriteArray(HISTORY_STORAGE_KEY, history);
}

export function loadThemePreference(): ThemeMode {
  if (typeof window === "undefined") return "dark";
  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
    return raw === "light" ? "light" : "dark";
  } catch {
    return "dark";
  }
}

export function saveThemePreference(theme: ThemeMode): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore
  }
}

export function loadOfflineModePreference(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(OFFLINE_MODE_KEY) === "true";
  } catch {
    return false;
  }
}

export function saveOfflineModePreference(offline: boolean): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(OFFLINE_MODE_KEY, String(offline));
  } catch {
    // Ignore
  }
}

export function loadSavedHackathons(): HackathonEvent[] {
  return safeReadArray<HackathonEvent>(SAVED_HACKS_KEY);
}

export function saveSavedHackathons(events: HackathonEvent[]): void {
  safeWriteArray(SAVED_HACKS_KEY, events);
}

export function loadInterestNotes(): HackathonInterestNote[] {
  return safeReadArray<HackathonInterestNote>(HACK_INTEREST_KEY);
}

export function saveInterestNotes(notes: HackathonInterestNote[]): void {
  safeWriteArray(HACK_INTEREST_KEY, notes);
}

export function loadSavedOpportunities(): OpportunityItem[] {
  return safeReadArray<OpportunityItem>(SAVED_OPPS_KEY);
}

export function saveSavedOpportunities(opps: OpportunityItem[]): void {
  safeWriteArray(SAVED_OPPS_KEY, opps);
}

export function loadDeadlines(): DeadlineItem[] {
  return safeReadArray<DeadlineItem>(DEADLINES_KEY);
}

export function saveDeadlines(deadlines: DeadlineItem[]): void {
  safeWriteArray(DEADLINES_KEY, deadlines);
}

export function loadRecentlyViewed(): RecentlyViewedItem[] {
  return safeReadArray<RecentlyViewedItem>(RECENTLY_VIEWED_KEY);
}

export function saveRecentlyViewed(items: RecentlyViewedItem[]): void {
  safeWriteArray(RECENTLY_VIEWED_KEY, items);
}

export function loadDemoModePreference(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(DEMO_MODE_KEY) === "true";
  } catch {
    return false;
  }
}

export function saveDemoModePreference(enabled: boolean): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(DEMO_MODE_KEY, String(enabled));
  } catch {
    // Ignore
  }
}

export function loadUserProfile(): StudentProfile {
  if (typeof window === "undefined") return DEFAULT_STUDENT_PROFILE;
  try {
    const raw = window.localStorage.getItem(USER_PROFILE_KEY);
    if (!raw) return DEFAULT_STUDENT_PROFILE;
    const parsed = JSON.parse(raw) as Partial<StudentProfile>;
    return {
      fullName: typeof parsed.fullName === "string" ? parsed.fullName : "",
      collegeOrBranch:
        typeof parsed.collegeOrBranch === "string" ? parsed.collegeOrBranch : "",
      gmail: typeof parsed.gmail === "string" ? parsed.gmail : "",
      whatsapp: typeof parsed.whatsapp === "string" ? parsed.whatsapp : "",
      telegram: typeof parsed.telegram === "string" ? parsed.telegram : "",
      instagram: typeof parsed.instagram === "string" ? parsed.instagram : "",
      leadTimeRules: {
        remind24h: parsed.leadTimeRules?.remind24h ?? true,
        remind3h: parsed.leadTimeRules?.remind3h ?? true,
        alertOverdue: parsed.leadTimeRules?.alertOverdue ?? true,
        browserPush: parsed.leadTimeRules?.browserPush ?? false,
      },
      updatedAt: parsed.updatedAt,
    };
  } catch {
    return DEFAULT_STUDENT_PROFILE;
  }
}

export function saveUserProfile(profile: StudentProfile): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(USER_PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore
  }
}

export function clearUserProfile(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(USER_PROFILE_KEY);
  } catch {
    // Ignore
  }
}

export function loadBrowserNotifiedLog(): Record<string, string> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(BROWSER_NOTIFIED_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, string>;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function saveBrowserNotifiedLog(log: Record<string, string>): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(BROWSER_NOTIFIED_KEY, JSON.stringify(log));
  } catch {
    // Ignore
  }
}
