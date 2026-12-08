import { computeDeadlineUrgency, normalizeDateKey } from "./deadlineUtils.ts";
import type {
  DeadlineItem,
  ReminderLeadTimeRules,
  StudentProfile,
} from "./types";

export type UrgentReason = "overdue" | "closing" | "within24h";

export interface UrgentReminderMatch {
  deadline: DeadlineItem;
  reason: UrgentReason;
  timingLabel: string;
  daysDiff: number;
}

export interface ChannelDispatchLinks {
  subject: string;
  message: string;
  gmailUrl: string;
  whatsappUrl: string;
  telegramUrl: string;
  instagramUrl: string;
}

/** Extracts 2-letter uppercase initials from a student's full name. */
export function getProfileInitials(fullName: string): string {
  const parts = fullName
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "";
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/** Returns true when at least one contact channel (Gmail, WhatsApp, Telegram, or Instagram) is set. */
export function isProfileConnected(profile: StudentProfile): boolean {
  return Boolean(
    profile.gmail.trim() ||
      profile.whatsapp.trim() ||
      profile.telegram.trim() ||
      profile.instagram.trim()
  );
}

/** Checks whether a string looks like a valid email address. */
export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

/** Strips non-digit characters so WhatsApp wa.me links receive clean international digits. */
export function sanitizeWhatsAppNumber(raw: string): string {
  return raw.replace(/[^\d]/g, "");
}

/** Evaluates pending deadlines against the student's reminder lead-time rules. */
export function evaluateUrgentDeadlines(
  deadlines: DeadlineItem[],
  rules: ReminderLeadTimeRules,
  nowDate: Date = new Date()
): UrgentReminderMatch[] {
  const matches: UrgentReminderMatch[] = [];

  for (const deadline of deadlines) {
    if (deadline.completed) continue;
    const urgency = computeDeadlineUrgency(deadline.dueDateIso, false, nowDate);
    if (urgency.daysDiff === 999) continue;

    if (urgency.daysDiff < 0 && rules.alertOverdue) {
      const overdueDays = Math.abs(urgency.daysDiff);
      matches.push({
        deadline,
        reason: "overdue",
        timingLabel: `is overdue by ${overdueDays} day${overdueDays === 1 ? "" : "s"}`,
        daysDiff: urgency.daysDiff,
      });
    } else if (urgency.daysDiff === 0 && (rules.remind3h || rules.remind24h)) {
      matches.push({
        deadline,
        reason: "closing",
        timingLabel: "closes today",
        daysDiff: 0,
      });
    } else if (urgency.daysDiff === 1 && rules.remind24h) {
      matches.push({
        deadline,
        reason: "within24h",
        timingLabel: "is due within 24 hours",
        daysDiff: 1,
      });
    }
  }

  return matches.sort((a, b) => a.daysDiff - b.daysDiff);
}

/** Builds a calm, personalized reminder headline addressed to the student. */
export function buildPersonalizedHeadline(
  profile: StudentProfile,
  match: UrgentReminderMatch
): string {
  const firstName = profile.fullName.trim().split(/\s+/)[0];
  const prefix = firstName ? `Heads up, ${firstName}` : "Heads up";
  return `${prefix} — ${match.deadline.title} ${match.timingLabel}`;
}

/** Formats a multi-channel reminder message containing student, deadline, and link info. */
export function formatReminderMessage(
  deadline: DeadlineItem,
  profile: StudentProfile,
  timingLabel?: string
): string {
  const firstName = profile.fullName.trim().split(/\s+/)[0];
  const greeting = firstName ? `Hi ${firstName},` : "CampusPilot AI Reminder:";
  const dueKey = normalizeDateKey(deadline.dueDateIso);
  const lines = [
    `${greeting}`,
    `Deadline Alert: ${deadline.title}`,
    `Category: ${deadline.category}`,
    `Due Date: ${dueKey}${timingLabel ? ` (${timingLabel})` : ""}`,
  ];
  if (deadline.notes?.trim()) {
    lines.push(`Notes: ${deadline.notes.trim()}`);
  }
  if (deadline.officialUrl) {
    lines.push(`Official Link: ${deadline.officialUrl}`);
  }
  lines.push("— Sent via CampusPilot AI Deadline Radar");
  return lines.join("\n");
}

/** Generates zero-config 1-click dispatch URLs for Gmail, WhatsApp, Telegram, and Instagram. */
export function buildChannelDispatchLinks(
  deadline: DeadlineItem,
  profile: StudentProfile,
  appUrl: string = "https://campuspilot.local",
  timingLabel?: string
): ChannelDispatchLinks {
  const subject = `[CampusPilot AI] Deadline Alert: ${deadline.title} (${normalizeDateKey(deadline.dueDateIso)})`;
  const message = formatReminderMessage(deadline, profile, timingLabel);
  const toGmail = profile.gmail.trim();
  const cleanPhone = sanitizeWhatsAppNumber(profile.whatsapp);

  const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
    toGmail
  )}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;

  const whatsappUrl = cleanPhone
    ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`
    : `https://wa.me/?text=${encodeURIComponent(message)}`;

  const telegramUrl = `https://t.me/share/url?url=${encodeURIComponent(
    deadline.officialUrl || appUrl
  )}&text=${encodeURIComponent(message)}`;

  const instagramUrl = "https://www.instagram.com/direct/inbox/";

  return {
    subject,
    message,
    gmailUrl,
    whatsappUrl,
    telegramUrl,
    instagramUrl,
  };
}
