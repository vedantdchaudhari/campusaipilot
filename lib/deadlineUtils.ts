import type {
  DeadlineCategory,
  DeadlineItem,
  HackathonEvent,
  OpportunityItem,
} from "./types";

export interface DeadlineUrgency {
  label: string;
  tone: "overdue" | "today" | "soon" | "upcoming" | "completed";
  daysDiff: number;
}

export function normalizeDateKey(isoOrDate: string): string {
  const d = new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) return isoOrDate.slice(0, 10);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function computeDeadlineUrgency(
  dueDateIso: string,
  completed: boolean,
  nowDate: Date = new Date()
): DeadlineUrgency {
  if (completed) {
    return { label: "COMPLETED", tone: "completed", daysDiff: 0 };
  }

  const due = new Date(dueDateIso);
  if (Number.isNaN(due.getTime())) {
    return { label: "UNSCHEDULED", tone: "upcoming", daysDiff: 999 };
  }

  const todayMidnight = new Date(
    nowDate.getFullYear(),
    nowDate.getMonth(),
    nowDate.getDate()
  ).getTime();
  const dueMidnight = new Date(
    due.getFullYear(),
    due.getMonth(),
    due.getDate()
  ).getTime();
  const daysDiff = Math.round((dueMidnight - todayMidnight) / 86400000);

  if (daysDiff < 0) {
    return {
      label: `OVERDUE (${Math.abs(daysDiff)}d)`,
      tone: "overdue",
      daysDiff,
    };
  }
  if (daysDiff === 0) {
    return { label: "DUE TODAY", tone: "today", daysDiff: 0 };
  }
  if (daysDiff <= 7) {
    return {
      label: `DUE IN ${daysDiff}D`,
      tone: "soon",
      daysDiff,
    };
  }
  return {
    label: `IN ${daysDiff} DAYS`,
    tone: "upcoming",
    daysDiff,
  };
}

export function sortDeadlinesNearest(items: DeadlineItem[]): DeadlineItem[] {
  return [...items].sort((a, b) => {
    if (a.completed !== b.completed) return a.completed ? 1 : -1;
    return Date.parse(a.dueDateIso) - Date.parse(b.dueDateIso);
  });
}

function mapOppCategoryToDeadlineCategory(
  cat: OpportunityItem["category"]
): DeadlineCategory {
  if (cat === "Scholarships") return "Scholarships";
  if (cat === "Internships") return "Internships";
  return "Personal Tasks";
}

export function collectValidDeadlinesFromSaved(
  savedHackathons: HackathonEvent[],
  savedOpportunities: OpportunityItem[],
  existingDeadlines: DeadlineItem[]
): DeadlineItem[] {
  const existingSourceIds = new Set(
    existingDeadlines.map((d) => d.sourceItemId).filter(Boolean)
  );
  const additions: DeadlineItem[] = [];
  const nowIso = new Date().toISOString();

  for (const h of savedHackathons) {
    if (!h.registrationDeadlineIso || Number.isNaN(Date.parse(h.registrationDeadlineIso))) {
      continue;
    }
    if (existingSourceIds.has(h.id)) continue;
    additions.push({
      id: `dl-hack-${h.id}`,
      title: `${h.name} — Registration`,
      category: "Hackathons",
      dueDateIso: h.registrationDeadlineIso,
      notes: `Organizer: ${h.organizer}`,
      completed: false,
      sourceType: "SYNCED_SAVED_ITEM",
      sourceItemId: h.id,
      officialUrl: h.registrationUrl ?? h.officialSourceUrl,
      createdAt: nowIso,
    });
  }

  for (const o of savedOpportunities) {
    if (!o.deadlineIso || Number.isNaN(Date.parse(o.deadlineIso))) {
      continue;
    }
    if (existingSourceIds.has(o.id)) continue;
    additions.push({
      id: `dl-opp-${o.id}`,
      title: `${o.name} (${o.category})`,
      category: mapOppCategoryToDeadlineCategory(o.category),
      dueDateIso: o.deadlineIso,
      notes: `Organizer: ${o.organizer}`,
      completed: false,
      sourceType: "SYNCED_SAVED_ITEM",
      sourceItemId: o.id,
      officialUrl: o.applicationUrl ?? o.officialSourceUrl,
      createdAt: nowIso,
    });
  }

  return additions;
}
