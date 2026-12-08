"use client";

import { useEffect, useState } from "react";
import {
  Bell,
  CheckCircle2,
  GraduationCap,
  Info,
  Instagram,
  Mail,
  MessageCircle,
  RotateCcw,
  Save,
  Send,
  ShieldCheck,
  User,
  X,
} from "lucide-react";
import {
  buildPersonalizedHeadline,
  getProfileInitials,
  isProfileConnected,
  isValidEmail,
  type UrgentReminderMatch,
} from "@/lib/reminderUtils";
import type { StudentProfile } from "@/lib/types";
import { ChannelDispatchButtons } from "./ChannelDispatchButtons";

interface ProfileDrawerProps {
  open: boolean;
  onClose: () => void;
  profile: StudentProfile;
  onSaveProfile: (next: StudentProfile) => void;
  onResetProfile: () => void;
  urgentMatches: UrgentReminderMatch[];
  serverEmailConfigured: boolean;
  serverEmailProvider: string | null;
  onServerEmailSent: (deadlineId: string, sentAt: string) => void;
  onNotifyToast: (msg: string) => void;
  onNavigateToDeadlines: () => void;
}

export function ProfileDrawer({
  open,
  onClose,
  profile,
  onSaveProfile,
  onResetProfile,
  urgentMatches,
  serverEmailConfigured,
  serverEmailProvider,
  onServerEmailSent,
  onNotifyToast,
  onNavigateToDeadlines,
}: ProfileDrawerProps) {
  const [draft, setDraft] = useState<StudentProfile>(profile);
  const [testingEmail, setTestingEmail] = useState(false);
  const [pushStatus, setPushStatus] = useState<string>("default");

  useEffect(() => {
    setDraft(profile);
  }, [profile, open]);

  useEffect(() => {
    if (typeof window !== "undefined" && "Notification" in window) {
      setPushStatus(Notification.permission);
    } else {
      setPushStatus("unsupported");
    }
  }, [open]);

  if (!open) return null;

  const initials = getProfileInitials(draft.fullName);
  const connected = isProfileConnected(draft);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveProfile({
      ...draft,
      fullName: draft.fullName.trim(),
      collegeOrBranch: draft.collegeOrBranch.trim(),
      gmail: draft.gmail.trim(),
      whatsapp: draft.whatsapp.trim(),
      telegram: draft.telegram.trim(),
      instagram: draft.instagram.trim(),
      updatedAt: new Date().toISOString(),
    });
    onNotifyToast("Student profile & reminder channels saved.");
  };

  const handleTogglePush = async (checked: boolean) => {
    if (checked && typeof window !== "undefined" && "Notification" in window) {
      if (Notification.permission === "default") {
        const perm = await Notification.requestPermission();
        setPushStatus(perm);
        if (perm !== "granted") {
          onNotifyToast("Browser notification permission was not granted.");
          setDraft((prev) => ({
            ...prev,
            leadTimeRules: { ...prev.leadTimeRules, browserPush: false },
          }));
          return;
        }
      } else if (Notification.permission === "denied") {
        setPushStatus("denied");
        onNotifyToast("Browser notifications are blocked in site settings.");
        return;
      }
    }
    setDraft((prev) => ({
      ...prev,
      leadTimeRules: { ...prev.leadTimeRules, browserPush: checked },
    }));
  };

  const handleVerifyOrTestGmail = async () => {
    const email = draft.gmail.trim();
    if (!isValidEmail(email)) {
      onNotifyToast("Enter a valid Gmail address first.");
      return;
    }

    if (serverEmailConfigured) {
      setTestingEmail(true);
      try {
        const res = await fetch("/api/remind", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            to: email,
            studentName: draft.fullName.trim() || "Student",
            deadlineTitle: "Profile Channel Verification Test",
            category: "System Check",
            dueDateIso: new Date().toISOString().slice(0, 10),
            timingLabel: "test verification",
          }),
        });
        const json = (await res.json()) as { sent?: boolean; error?: string; reason?: string };
        if (json.sent) {
          onNotifyToast(`Test alert sent to ${email}!`);
        } else {
          onNotifyToast(json.reason || json.error || "Could not send test email.");
        }
      } catch {
        onNotifyToast("Failed to contact /api/remind.");
      } finally {
        setTestingEmail(false);
      }
    } else {
      const subject = encodeURIComponent("[CampusPilot AI] Gmail Reminder Test");
      const body = encodeURIComponent(
        `Hi ${draft.fullName.trim() || "there"},\n\nThis confirms your CampusPilot AI 1-click Gmail reminder link works for ${email}.`
      );
      window.open(
        `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(email)}&su=${subject}&body=${body}`,
        "_blank",
        "noopener,noreferrer"
      );
      onNotifyToast("Opened Gmail Compose test window.");
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Student Profile & Multi-Channel Reminder Hub"
    >
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Close profile drawer"
        onClick={onClose}
        className="fixed inset-0 bg-[#131624]/65 backdrop-blur-xs cursor-pointer"
      />

      {/* Slide-over Panel */}
      <aside className="relative z-10 w-full max-w-md h-full overflow-y-auto border-l border-[#C5CDE6] dark:border-[#292E47] bg-[#E6EAF5] dark:bg-[#131624] text-[#1E243B] dark:text-[#C0CAF5] shadow-2xl flex flex-col">
        {/* Drawer Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-[#C5CDE6] dark:border-[#292E47] bg-[#FFFFFF]/95 dark:bg-[#1A1E32]/95 px-4 py-3.5 backdrop-blur-md">
          <div className="flex items-center gap-3 min-w-0">
            <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-[#3B5BDB] dark:border-[#7AA2F7] bg-[#3B5BDB]/12 dark:bg-[#7AA2F7]/15 font-mono text-sm font-bold text-[#3B5BDB] dark:text-[#7AA2F7]">
              {initials || <User className="h-4 w-4" />}
              <span
                className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-[#FFFFFF] dark:border-[#1A1E32] ${
                  connected
                    ? "bg-[#0D9488] dark:bg-[#73DACA]"
                    : "bg-[#B45309] dark:bg-[#E0AF68]"
                }`}
              />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-bold truncate">
                {draft.fullName.trim() || "Student Profile & Alerts"}
              </h2>
              <p className="text-[11px] text-[#586182] dark:text-[#7882A6] truncate">
                {connected
                  ? "Reminder channels connected"
                  : "Connect Gmail & social channels"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile drawer"
            className="rounded-lg border border-[#C5CDE6] dark:border-[#292E47] bg-[#FFFFFF] dark:bg-[#131624] p-1.5 text-[#586182] dark:text-[#7882A6] hover:text-[#1E243B] dark:hover:text-[#C0CAF5] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-4 space-y-5 flex-1">
          {/* Honesty Notice: Server Email vs 1-Click Dispatch */}
          <div className="rounded-xl border border-[#3B5BDB]/30 dark:border-[#7AA2F7]/30 bg-[#FFFFFF] dark:bg-[#1A1E32] p-3 text-[11px] space-y-1">
            <div className="flex items-center gap-1.5 font-mono font-bold uppercase tracking-wider text-[#3B5BDB] dark:text-[#7AA2F7]">
              <Info className="h-3.5 w-3.5" />
              <span>Dispatch Mode Status</span>
            </div>
            <p className="text-[#586182] dark:text-[#7882A6] leading-relaxed">
              {serverEmailConfigured ? (
                <>
                  <span className="font-semibold text-[#0D9488] dark:text-[#73DACA]">
                    Automated Server Email Active ({serverEmailProvider})
                  </span>{" "}
                  via <code className="font-mono">/api/remind</code>, plus 1-Click Instant Dispatch for Gmail, WhatsApp, Telegram, and Instagram.
                </>
              ) : (
                <>
                  <span className="font-semibold text-[#1E243B] dark:text-[#C0CAF5]">
                    1-Click Instant Channel Dispatch Active
                  </span>{" "}
                  (100% zero-config). WhatsApp/Telegram/Gmail open pre-filled in your browser; Instagram copies your alert for DM. Add <code className="font-mono">RESEND_API_KEY</code> or <code className="font-mono">EMAIL_WEBHOOK_URL</code> in <code className="font-mono">.env.local</code> for background server emails.
                </>
              )}
            </p>
          </div>

          {/* Profile Form */}
          <form onSubmit={handleSave} className="space-y-4">
            {/* 1. Student Identity */}
            <section className="rounded-xl border border-[#C5CDE6] dark:border-[#292E47] bg-[#FFFFFF] dark:bg-[#1A1E32] p-3.5 space-y-3">
              <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[#586182] dark:text-[#7882A6]">
                <GraduationCap className="h-3.5 w-3.5 text-[#3B5BDB] dark:text-[#7AA2F7]" />
                <span>Student Identity</span>
              </div>

              <div className="space-y-2.5">
                <div>
                  <label className="block text-[11px] font-semibold mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={draft.fullName}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, fullName: e.target.value }))
                    }
                    placeholder="e.g., Vedant Chaudhari"
                    className="w-full rounded-lg border border-[#C5CDE6] dark:border-[#292E47] bg-[#E6EAF5] dark:bg-[#131624] px-3 py-2 text-xs text-[#1E243B] dark:text-[#C0CAF5] focus:outline-none focus:border-[#3B5BDB] dark:focus:border-[#7AA2F7]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold mb-1">
                    College / Branch <span className="text-[#586182] dark:text-[#7882A6] font-normal">(optional)</span>
                  </label>
                  <input
                    type="text"
                    value={draft.collegeOrBranch}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, collegeOrBranch: e.target.value }))
                    }
                    placeholder="e.g., B.Tech Computer Engineering"
                    className="w-full rounded-lg border border-[#C5CDE6] dark:border-[#292E47] bg-[#E6EAF5] dark:bg-[#131624] px-3 py-2 text-xs text-[#1E243B] dark:text-[#C0CAF5] focus:outline-none focus:border-[#3B5BDB] dark:focus:border-[#7AA2F7]"
                  />
                </div>
              </div>
            </section>

            {/* 2. Connected Channels */}
            <section className="rounded-xl border border-[#C5CDE6] dark:border-[#292E47] bg-[#FFFFFF] dark:bg-[#1A1E32] p-3.5 space-y-3">
              <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[#586182] dark:text-[#7882A6]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#0D9488] dark:text-[#73DACA]" />
                <span>Connected Channels</span>
              </div>

              <div className="space-y-2.5">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="inline-flex items-center gap-1 text-[11px] font-semibold">
                      <Mail className="h-3 w-3 text-[#E11D48] dark:text-[#F7768E]" />
                      <span>Primary Gmail Address</span>
                    </label>
                    <span className="rounded bg-[#0D9488]/12 dark:bg-[#73DACA]/15 px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#0D9488] dark:text-[#73DACA]">
                      PRIMARY
                    </span>
                  </div>
                  <div className="flex gap-1.5">
                    <input
                      type="email"
                      value={draft.gmail}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, gmail: e.target.value }))
                      }
                      placeholder="yourname@gmail.com"
                      className="flex-1 min-w-0 rounded-lg border border-[#C5CDE6] dark:border-[#292E47] bg-[#E6EAF5] dark:bg-[#131624] px-3 py-2 text-xs text-[#1E243B] dark:text-[#C0CAF5] focus:outline-none focus:border-[#3B5BDB] dark:focus:border-[#7AA2F7]"
                    />
                    <button
                      type="button"
                      disabled={testingEmail}
                      onClick={() => void handleVerifyOrTestGmail()}
                      className="shrink-0 rounded-lg border border-[#3B5BDB]/40 dark:border-[#7AA2F7]/40 bg-[#3B5BDB]/10 dark:bg-[#7AA2F7]/15 px-2.5 py-1.5 font-mono text-[10px] font-bold text-[#3B5BDB] dark:text-[#7AA2F7] hover:opacity-90 cursor-pointer"
                    >
                      {testingEmail ? "Testing..." : "Verify / Test"}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="inline-flex items-center gap-1 text-[11px] font-semibold mb-1">
                    <MessageCircle className="h-3 w-3 text-[#0D9488] dark:text-[#73DACA]" />
                    <span>WhatsApp Number</span>
                  </label>
                  <input
                    type="tel"
                    value={draft.whatsapp}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, whatsapp: e.target.value }))
                    }
                    placeholder="+91 98XXXXXXXX"
                    className="w-full rounded-lg border border-[#C5CDE6] dark:border-[#292E47] bg-[#E6EAF5] dark:bg-[#131624] px-3 py-2 text-xs text-[#1E243B] dark:text-[#C0CAF5] focus:outline-none focus:border-[#3B5BDB] dark:focus:border-[#7AA2F7]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="inline-flex items-center gap-1 text-[11px] font-semibold mb-1">
                      <Send className="h-3 w-3 text-[#3B5BDB] dark:text-[#7AA2F7]" />
                      <span>Telegram</span>
                    </label>
                    <input
                      type="text"
                      value={draft.telegram}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, telegram: e.target.value }))
                      }
                      placeholder="@username or t.me/..."
                      className="w-full rounded-lg border border-[#C5CDE6] dark:border-[#292E47] bg-[#E6EAF5] dark:bg-[#131624] px-3 py-2 text-xs text-[#1E243B] dark:text-[#C0CAF5] focus:outline-none focus:border-[#3B5BDB] dark:focus:border-[#7AA2F7]"
                    />
                  </div>
                  <div>
                    <label className="inline-flex items-center gap-1 text-[11px] font-semibold mb-1">
                      <Instagram className="h-3 w-3 text-[#7048E8] dark:text-[#BB9AF7]" />
                      <span>Instagram</span>
                    </label>
                    <input
                      type="text"
                      value={draft.instagram}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, instagram: e.target.value }))
                      }
                      placeholder="@username"
                      className="w-full rounded-lg border border-[#C5CDE6] dark:border-[#292E47] bg-[#E6EAF5] dark:bg-[#131624] px-3 py-2 text-xs text-[#1E243B] dark:text-[#C0CAF5] focus:outline-none focus:border-[#3B5BDB] dark:focus:border-[#7AA2F7]"
                    />
                  </div>
                </div>
              </div>
            </section>

            {/* 3. Reminder Lead-Time Rules */}
            <section className="rounded-xl border border-[#C5CDE6] dark:border-[#292E47] bg-[#FFFFFF] dark:bg-[#1A1E32] p-3.5 space-y-2.5">
              <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[#586182] dark:text-[#7882A6]">
                <Bell className="h-3.5 w-3.5 text-[#B45309] dark:text-[#E0AF68]" />
                <span>Reminder Lead-Time Rules</span>
              </div>

              <label className="flex items-center gap-2.5 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.leadTimeRules.remind24h}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      leadTimeRules: { ...p.leadTimeRules, remind24h: e.target.checked },
                    }))
                  }
                  className="rounded accent-[#3B5BDB] dark:accent-[#7AA2F7]"
                />
                <span>Remind 24 hours before deadline</span>
              </label>

              <label className="flex items-center gap-2.5 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.leadTimeRules.remind3h}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      leadTimeRules: { ...p.leadTimeRules, remind3h: e.target.checked },
                    }))
                  }
                  className="rounded accent-[#3B5BDB] dark:accent-[#7AA2F7]"
                />
                <span>Remind 3 hours before closing period</span>
              </label>

              <label className="flex items-center gap-2.5 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.leadTimeRules.alertOverdue}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      leadTimeRules: {
                        ...p.leadTimeRules,
                        alertOverdue: e.target.checked,
                      },
                    }))
                  }
                  className="rounded accent-[#3B5BDB] dark:accent-[#7AA2F7]"
                />
                <span>Alert immediately on overdue tasks</span>
              </label>

              <label className="flex items-center justify-between gap-2 text-xs cursor-pointer">
                <span className="flex items-center gap-2.5">
                  <input
                    type="checkbox"
                    checked={draft.leadTimeRules.browserPush}
                    onChange={(e) => void handleTogglePush(e.target.checked)}
                    className="rounded accent-[#3B5BDB] dark:accent-[#7AA2F7]"
                  />
                  <span>Enable Browser Push Notifications</span>
                </span>
                <span className="font-mono text-[10px] text-[#586182] dark:text-[#7882A6]">
                  {pushStatus}
                </span>
              </label>
            </section>

            {/* Save + Reset Buttons */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="submit"
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#3B5BDB] dark:bg-[#7AA2F7] px-4 py-2 text-xs font-bold text-white dark:text-[#131624] hover:opacity-95 cursor-pointer"
              >
                <Save className="h-3.5 w-3.5" />
                <span>Save Profile</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetProfile();
                  onNotifyToast("Profile & reminder channels disconnected.");
                }}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#E11D48]/40 dark:border-[#F7768E]/45 bg-[#FDA4AF]/15 dark:bg-[#F7768E]/12 px-3 py-2 text-xs font-semibold text-[#E11D48] dark:text-[#F7768E] hover:opacity-90 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset / Disconnect</span>
              </button>
            </div>
          </form>

          {/* 4. Upcoming Reminders Live from Deadline Radar */}
          <section className="rounded-xl border border-[#C5CDE6] dark:border-[#292E47] bg-[#FFFFFF] dark:bg-[#1A1E32] p-3.5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[#1E243B] dark:text-[#C0CAF5]">
                <Bell className="h-3.5 w-3.5 text-[#E11D48] dark:text-[#F7768E]" />
                <span>Upcoming Reminders ({urgentMatches.length})</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigateToDeadlines();
                }}
                className="font-mono text-[10px] font-semibold text-[#3B5BDB] dark:text-[#7AA2F7] hover:underline cursor-pointer"
              >
                Open Radar →
              </button>
            </div>

            {urgentMatches.length === 0 ? (
              <div className="rounded-lg border border-dashed border-[#C5CDE6] dark:border-[#292E47] bg-[#E6EAF5]/60 dark:bg-[#131624]/60 p-3 text-xs text-[#586182] dark:text-[#7882A6] flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-[#0D9488] dark:text-[#73DACA] shrink-0" />
                <span>
                  No near-deadline or overdue alerts triggered right now. Add a deadline due today or tomorrow in Deadline Radar to test multi-channel dispatch.
                </span>
              </div>
            ) : (
              <div className="space-y-2.5">
                {urgentMatches.map((match) => (
                  <div
                    key={match.deadline.id}
                    className="rounded-lg border border-[#C5CDE6] dark:border-[#292E47] bg-[#E6EAF5]/70 dark:bg-[#131624] p-2.5 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-semibold text-[#1E243B] dark:text-[#C0CAF5] leading-snug">
                        {buildPersonalizedHeadline(draft, match)}
                      </p>
                      <span
                        className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase ${
                          match.reason === "overdue"
                            ? "bg-[#FDA4AF]/25 dark:bg-[#F7768E]/15 text-[#E11D48] dark:text-[#F7768E]"
                            : "bg-[#FDE68A]/30 dark:bg-[#E0AF68]/15 text-[#B45309] dark:text-[#E0AF68]"
                        }`}
                      >
                        {match.reason === "overdue"
                          ? "OVERDUE"
                          : match.reason === "closing"
                            ? "TODAY"
                            : "24H"}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] font-mono text-[#586182] dark:text-[#7882A6]">
                      <span>{match.deadline.category}</span>
                      {match.deadline.lastRemindedAt && (
                        <span className="text-[#0D9488] dark:text-[#73DACA]">
                          Emailed {new Date(match.deadline.lastRemindedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </span>
                      )}
                    </div>
                    <ChannelDispatchButtons
                      deadline={match.deadline}
                      profile={draft}
                      timingLabel={match.timingLabel}
                      serverEmailConfigured={serverEmailConfigured}
                      onServerEmailSent={onServerEmailSent}
                      onNotifyToast={onNotifyToast}
                      compact
                    />
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </aside>
    </div>
  );
}
