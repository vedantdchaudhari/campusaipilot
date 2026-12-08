"use client";

import { useMemo, useState } from "react";
import {
  Bell,
  Calendar as CalendarIcon,
  CheckCircle2,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Clock,
  Edit3,
  ExternalLink,
  List,
  Plus,
  RefreshCw,
  Square,
  Trash2,
  UserCheck,
} from "lucide-react";
import {
  computeDeadlineUrgency,
  normalizeDateKey,
  sortDeadlinesNearest,
} from "@/lib/deadlineUtils";
import {
  buildPersonalizedHeadline,
  isProfileConnected,
  type UrgentReminderMatch,
} from "@/lib/reminderUtils";
import type { DeadlineCategory, DeadlineItem, StudentProfile } from "@/lib/types";
import { ChannelDispatchButtons } from "./ChannelDispatchButtons";
import { EmptyStateIllustration } from "./EmptyStateIllustration";
import { ResetButton } from "./ResetButton";

interface DeadlineRadarViewProps {
  deadlines: DeadlineItem[];
  onAddDeadline: (item: Omit<DeadlineItem, "id" | "createdAt">) => void;
  onUpdateDeadline: (item: DeadlineItem) => void;
  onDeleteDeadline: (id: string) => void;
  onToggleComplete: (id: string) => void;
  onSyncFromSaved: () => number;
  onLoadDemoDeadlines?: () => number;
  profile: StudentProfile;
  urgentMatches: UrgentReminderMatch[];
  serverEmailConfigured: boolean;
  onServerEmailSent: (deadlineId: string, sentAt: string) => void;
  onNotifyToast: (msg: string) => void;
  onOpenProfileDrawer: () => void;
}

const CATEGORIES: Array<"All" | DeadlineCategory> = [
  "All",
  "Hackathons",
  "Scholarships",
  "Internships",
  "Exams",
  "Project Submissions",
  "Personal Tasks",
];

type RadarSubTab = "upcoming" | "overdue" | "completed" | "calendar";

export function DeadlineRadarView({
  deadlines,
  onAddDeadline,
  onUpdateDeadline,
  onDeleteDeadline,
  onToggleComplete,
  onSyncFromSaved,
  onLoadDemoDeadlines,
  profile,
  urgentMatches,
  serverEmailConfigured,
  onServerEmailSent,
  onNotifyToast,
  onOpenProfileDrawer,
}: DeadlineRadarViewProps) {
  const [subTab, setSubTab] = useState<RadarSubTab>("upcoming");
  const [categoryFilter, setCategoryFilter] = useState<"All" | DeadlineCategory>("All");
  const [syncMsg, setSyncMsg] = useState<string | null>(null);

  // Add / Edit form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<DeadlineCategory>("Hackathons");
  const [dueDate, setDueDate] = useState("");
  const [notes, setNotes] = useState("");

  // Calendar month cursor
  const [calMonth, setCalMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const sorted = useMemo(() => sortDeadlinesNearest(deadlines), [deadlines]);

  const byCategory = useMemo(() => {
    if (categoryFilter === "All") return sorted;
    return sorted.filter((d) => d.category === categoryFilter);
  }, [sorted, categoryFilter]);

  const upcomingList = useMemo(
    () =>
      byCategory.filter((d) => {
        if (d.completed) return false;
        const u = computeDeadlineUrgency(d.dueDateIso, false);
        return u.daysDiff >= 0;
      }),
    [byCategory]
  );

  const overdueList = useMemo(
    () =>
      byCategory.filter((d) => {
        if (d.completed) return false;
        const u = computeDeadlineUrgency(d.dueDateIso, false);
        return u.daysDiff < 0;
      }),
    [byCategory]
  );

  const completedList = useMemo(
    () => byCategory.filter((d) => d.completed),
    [byCategory]
  );

  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !dueDate) return;

    if (editingId) {
      const existing = deadlines.find((d) => d.id === editingId);
      if (existing) {
        onUpdateDeadline({
          ...existing,
          title: title.trim(),
          category,
          dueDateIso: dueDate,
          notes: notes.trim() || undefined,
        });
      }
      setEditingId(null);
    } else {
      onAddDeadline({
        title: title.trim(),
        category,
        dueDateIso: dueDate,
        notes: notes.trim() || undefined,
        completed: false,
        sourceType: "USER_CREATED",
      });
    }

    setTitle("");
    setDueDate("");
    setNotes("");
  };

  const startEdit = (item: DeadlineItem) => {
    setEditingId(item.id);
    setTitle(item.title);
    setCategory(item.category);
    setDueDate(normalizeDateKey(item.dueDateIso));
    setNotes(item.notes ?? "");
  };

  const handleReset = () => {
    setEditingId(null);
    setTitle("");
    setCategory("Hackathons");
    setDueDate("");
    setNotes("");
    setCategoryFilter("All");
    setSubTab("upcoming");
    setSyncMsg(null);
  };

  const handleSync = () => {
    const added = onSyncFromSaved();
    setSyncMsg(
      added > 0
        ? `Synced ${added} verified deadline${added > 1 ? "s" : ""} from your saved items.`
        : "No new valid dates found in your saved items (dates are only synced when officially published)."
    );
    setTimeout(() => setSyncMsg(null), 4000);
  };

  // Calendar Grid Helpers
  const year = calMonth.getFullYear();
  const month = calMonth.getMonth();
  const firstDayOfWeek = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const deadlinesByDay = useMemo(() => {
    const map = new Map<string, DeadlineItem[]>();
    for (const d of byCategory) {
      const key = normalizeDateKey(d.dueDateIso);
      const list = map.get(key) ?? [];
      list.push(d);
      map.set(key, list);
    }
    return map;
  }, [byCategory]);

  const activeList =
    subTab === "upcoming"
      ? upcomingList
      : subTab === "overdue"
        ? overdueList
        : completedList;

  const profileConnected = isProfileConnected(profile);
  const topUrgent = urgentMatches[0] ?? null;
  const urgentById = useMemo(
    () => new Map(urgentMatches.map((m) => [m.deadline.id, m])),
    [urgentMatches]
  );

  return (
    <div className="space-y-5">
      {/* Personalized Near-Deadline Watcher Banner */}
      {topUrgent && (
        <section
          aria-label="Urgent Deadline Reminder Alert"
          className="rounded-xl border border-[#B45309]/40 dark:border-[#E0AF68]/45 bg-[#FDE68A]/20 dark:bg-[#E0AF68]/10 p-4 space-y-2.5"
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="flex items-start gap-2.5">
              <Bell className="h-4 w-4 text-[#B45309] dark:text-[#E0AF68] shrink-0 mt-0.5" />
              <div>
                <p className="text-xs sm:text-sm font-bold text-[#1E243B] dark:text-[#C0CAF5]">
                  {buildPersonalizedHeadline(profile, topUrgent)}
                </p>
                <p className="text-[11px] text-[#586182] dark:text-[#7882A6] mt-0.5">
                  {profileConnected
                    ? `1-click multi-channel reminder ready (${urgentMatches.length} urgent task${urgentMatches.length === 1 ? "" : "s"}).`
                    : "Connect your Gmail, WhatsApp, Telegram, or Instagram in your top-right Profile to personalize reminders."}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenProfileDrawer}
              className="inline-flex items-center gap-1 rounded-lg border border-[#3B5BDB]/35 dark:border-[#7AA2F7]/40 bg-[#FFFFFF] dark:bg-[#1A1E32] px-2.5 py-1 text-[11px] font-semibold text-[#3B5BDB] dark:text-[#7AA2F7] hover:opacity-90 cursor-pointer shrink-0"
            >
              <UserCheck className="h-3.5 w-3.5" />
              <span>{profileConnected ? "Reminder Hub" : "Connect Profile"}</span>
            </button>
          </div>
          <ChannelDispatchButtons
            deadline={topUrgent.deadline}
            profile={profile}
            timingLabel={topUrgent.timingLabel}
            serverEmailConfigured={serverEmailConfigured}
            onServerEmailSent={onServerEmailSent}
            onNotifyToast={onNotifyToast}
          />
        </section>
      )}

      {/* Header & Sync Bar */}
      <section className="rounded-xl border border-[#C5CDE6] dark:border-[#292E47] bg-[#FFFFFF] dark:bg-[#1A1E32] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-amber-500" />
              <h2 className="text-base sm:text-lg font-bold text-[#1E243B] dark:text-[#C0CAF5]">
                Deadline Radar — Personal Deadline Manager
              </h2>
            </div>
            <p className="text-xs text-[#586182] dark:text-[#7882A6] mt-0.5">
              Track hackathon cutoffs, scholarship windows, exams, and project submissions in localStorage.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onLoadDemoDeadlines && (
              <button
                type="button"
                onClick={() => {
                  const added = onLoadDemoDeadlines();
                  setSyncMsg(
                    added > 0
                      ? `Loaded ${added} [DEMO SAMPLE] deadline${added > 1 ? "s" : ""} for presentation.`
                      : "Demo sample deadlines are already loaded."
                  );
                  setTimeout(() => setSyncMsg(null), 4000);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#7048E8]/35 dark:border-[#BB9AF7]/40 bg-[#7048E8]/10 dark:bg-[#BB9AF7]/12 px-3 py-1.5 text-xs font-semibold text-[#7048E8] dark:text-[#BB9AF7] hover:opacity-90 cursor-pointer"
              >
                <span>Load Demo Deadlines</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleSync}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#0D9488]/40 dark:border-[#73DACA]/40 bg-[#5EEAD4]/20 dark:bg-[#73DACA]/12 px-3 py-1.5 text-xs font-semibold text-[#0D9488] dark:text-[#73DACA] hover:opacity-90 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Sync Dates from Saved Items</span>
            </button>

            <ResetButton onReset={handleReset} />
          </div>
        </div>

        {syncMsg && (
          <div className="rounded-lg border border-sky-500/40 bg-sky-500/10 px-3 py-2 text-xs text-sky-800 dark:text-sky-200">
            {syncMsg}
          </div>
        )}

        {/* Add / Edit Deadline Form */}
        <form
          onSubmit={handleSubmitForm}
          className="grid grid-cols-1 md:grid-cols-12 gap-2.5 rounded-xl border border-[#C5CDE6] dark:border-[#292E47] bg-[#E6EAF5] dark:bg-[#131624] p-3"
        >
          <input
            required
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Deadline title (e.g., Turnitin Plagiarism Check)"
            aria-label="Deadline title"
            className="md:col-span-4 rounded-lg border border-[#C5CDE6] dark:border-[#292E47] bg-white dark:bg-[#131624] px-3 py-2 text-xs text-[#1E243B] dark:text-[#C0CAF5] focus:outline-none focus:border-amber-500"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as DeadlineCategory)}
            aria-label="Deadline category"
            className="md:col-span-2 rounded-lg border border-[#C5CDE6] dark:border-[#292E47] bg-white dark:bg-[#131624] px-2.5 py-2 text-xs text-[#1E243B] dark:text-[#C0CAF5]"
          >
            {CATEGORIES.filter((c) => c !== "All").map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          <input
            required
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            aria-label="Due date"
            className="md:col-span-2 rounded-lg border border-[#C5CDE6] dark:border-[#292E47] bg-white dark:bg-[#131624] px-2.5 py-2 text-xs text-[#1E243B] dark:text-[#C0CAF5]"
          />
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Notes (optional)"
            aria-label="Deadline notes"
            className="md:col-span-2 rounded-lg border border-[#C5CDE6] dark:border-[#292E47] bg-white dark:bg-[#131624] px-3 py-2 text-xs text-[#1E243B] dark:text-[#C0CAF5]"
          />
          <div className="md:col-span-2 flex gap-1.5">
            <button
              type="submit"
              className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg bg-[#3B5BDB] dark:bg-[#7AA2F7] hover:opacity-95 px-3 py-2 text-xs font-bold text-white dark:text-[#131624] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{editingId ? "Update" : "Add Deadline"}</span>
            </button>
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setTitle("");
                  setDueDate("");
                  setNotes("");
                }}
                className="rounded-lg border border-[#C5CDE6] dark:border-[#292E47] px-2.5 py-2 text-xs cursor-pointer"
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </section>

      {/* View Switcher & Category Filter */}
      <section className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 rounded-xl border border-[#C5CDE6] dark:border-[#292E47] bg-white/80 dark:bg-[#1A1E32]/80 px-4 py-3">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { key: "upcoming", label: `Upcoming (${upcomingList.length})`, Icon: List },
              { key: "overdue", label: `Overdue (${overdueList.length})`, Icon: Clock },
              { key: "completed", label: `Completed (${completedList.length})`, Icon: CheckCircle2 },
              { key: "calendar", label: "Calendar View", Icon: CalendarIcon },
            ] as const
          ).map(({ key, label, Icon }) => (
            <button
              key={key}
              type="button"
              onClick={() => setSubTab(key)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-xs font-semibold transition-colors cursor-pointer ${
                subTab === key
                  ? "border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300"
                  : "border-[#C5CDE6] dark:border-[#292E47] text-[#586182] dark:text-[#C0CAF5] hover:bg-[#DCE2F2] dark:hover:bg-[#292E47]"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <span className="font-mono text-[11px] uppercase text-[#586182]">Category:</span>
          <select
            aria-label="Filter deadlines by category"
            value={categoryFilter}
            onChange={(e) =>
              setCategoryFilter(e.target.value as "All" | DeadlineCategory)
            }
            className="rounded-lg border border-[#C5CDE6] dark:border-[#292E47] bg-white dark:bg-[#131624] px-2.5 py-1.5 font-mono text-xs text-[#1E243B] dark:text-[#C0CAF5]"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* Calendar View OR List View */}
      {subTab === "calendar" ? (
        <section className="rounded-xl border border-[#C5CDE6] dark:border-[#292E47] bg-white/95 dark:bg-[#1A1E32]/90 p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-mono text-sm font-bold text-[#1E243B] dark:text-[#C0CAF5]">
              {calMonth.toLocaleString("en-IN", { month: "long", year: "numeric" })}
            </h3>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setCalMonth(new Date(year, month - 1, 1))}
                aria-label="Previous month"
                className="rounded-lg border border-[#C5CDE6] dark:border-[#292E47] p-1.5 hover:bg-[#DCE2F2] dark:hover:bg-[#292E47] cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setCalMonth(new Date(year, month + 1, 1))}
                aria-label="Next month"
                className="rounded-lg border border-[#C5CDE6] dark:border-[#292E47] p-1.5 hover:bg-[#DCE2F2] dark:hover:bg-[#292E47] cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1.5 text-center font-mono text-[10px] uppercase text-[#586182]">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {Array.from({ length: firstDayOfWeek }).map((_, i) => (
              <div key={`pad-${i}`} className="h-20 rounded-lg bg-[#DCE2F2]/40 dark:bg-[#131624]/30" />
            ))}
            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const dayNum = idx + 1;
              const dateKey = `${year}-${String(month + 1).padStart(2, "0")}-${String(dayNum).padStart(2, "0")}`;
              const dayItems = deadlinesByDay.get(dateKey) ?? [];
              return (
                <div
                  key={dateKey}
                  className="min-h-20 rounded-lg border border-[#C5CDE6] dark:border-[#292E47] bg-[#E6EAF5]/70 dark:bg-[#131624]/80 p-1.5 flex flex-col gap-1"
                >
                  <span className="font-mono text-[11px] font-semibold text-[#1E243B] dark:text-[#C0CAF5]">
                    {dayNum}
                  </span>
                  {dayItems.slice(0, 2).map((item) => (
                    <div
                      key={item.id}
                      title={item.title}
                      className={`truncate rounded px-1 py-0.5 font-mono text-[9px] font-semibold ${
                        item.completed
                          ? "bg-emerald-500/15 text-emerald-500 line-through"
                          : "bg-amber-500/20 text-amber-700 dark:text-amber-300"
                      }`}
                    >
                      {item.title}
                    </div>
                  ))}
                  {dayItems.length > 2 && (
                    <span className="font-mono text-[9px] text-[#586182]">
                      +{dayItems.length - 2} more
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      ) : activeList.length === 0 ? (
        <section className="rounded-xl border border-dashed border-[#C5CDE6] dark:border-[#292E47] bg-[#FFFFFF]/70 dark:bg-[#1A1E32]/70 p-8 text-center space-y-2 text-xs text-[#586182] dark:text-[#7882A6]">
          <EmptyStateIllustration variant="calendar" />
          <div>
            No {subTab} deadlines in this category. Add one above or sync dates from your saved items.
          </div>
        </section>
      ) : (
        <section className="divide-y divide-[#C5CDE6] dark:divide-[#292E47] rounded-xl border border-[#C5CDE6] dark:border-[#292E47] bg-white/95 dark:bg-[#1A1E32]/90 overflow-hidden">
          {activeList.map((item) => {
            const urgency = computeDeadlineUrgency(item.dueDateIso, item.completed);
            const badgeClass =
              urgency.tone === "overdue"
                ? "border-red-500/40 bg-red-500/15 text-red-600 dark:text-red-400"
                : urgency.tone === "today"
                  ? "border-red-500/50 bg-red-500/20 text-red-500"
                  : urgency.tone === "soon"
                    ? "border-amber-500/40 bg-amber-500/15 text-amber-700 dark:text-amber-300"
                    : urgency.tone === "completed"
                      ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                      : "border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-300";

            return (
              <div
                key={item.id}
                className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  item.completed ? "opacity-65" : ""
                }`}
              >
                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    onClick={() => onToggleComplete(item.id)}
                    aria-label={item.completed ? "Mark as pending" : "Mark as completed"}
                    className="mt-0.5 text-[#586182] hover:text-emerald-500 cursor-pointer"
                  >
                    {item.completed ? (
                      <CheckSquare className="h-4.5 w-4.5 text-emerald-500" />
                    ) : (
                      <Square className="h-4.5 w-4.5" />
                    )}
                  </button>

                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`text-sm font-semibold ${
                          item.completed
                            ? "line-through text-[#586182] dark:text-[#7882A6]"
                            : "text-[#1E243B] dark:text-[#C0CAF5]"
                        }`}
                      >
                        {item.title}
                      </span>
                      {item.isDemo && (
                        <span className="rounded border border-[#7048E8]/40 dark:border-[#BB9AF7]/45 bg-[#7048E8]/10 dark:bg-[#BB9AF7]/15 px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#7048E8] dark:text-[#BB9AF7]">
                          DEMO SAMPLE
                        </span>
                      )}
                      <span className="rounded border border-[#C5CDE6] dark:border-[#292E47] px-1.5 py-0.5 font-mono text-[10px] text-[#586182] dark:text-[#7882A6]">
                        {item.category}
                      </span>
                      <span
                        className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold ${badgeClass}`}
                      >
                        {urgency.label}
                      </span>
                    </div>
                    <div className="font-mono text-[11px] text-[#586182] dark:text-[#7882A6]">
                      Due: {new Date(item.dueDateIso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                      {item.notes ? ` • ${item.notes}` : ""}
                      {item.sourceType === "SYNCED_SAVED_ITEM" ? " • Synced from Saved Item" : ""}
                      {item.lastRemindedAt
                        ? ` • Emailed ${new Date(item.lastRemindedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`
                        : ""}
                    </div>
                    {!item.completed && (urgentById.has(item.id) || urgency.daysDiff <= 3) && (
                      <div className="pt-1.5">
                        <ChannelDispatchButtons
                          deadline={item}
                          profile={profile}
                          timingLabel={urgentById.get(item.id)?.timingLabel}
                          serverEmailConfigured={serverEmailConfigured}
                          onServerEmailSent={onServerEmailSent}
                          onNotifyToast={onNotifyToast}
                          compact
                        />
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {item.officialUrl && (
                    <a
                      href={item.officialUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-lg border border-[#C5CDE6] dark:border-[#292E47] p-1.5 text-sky-600 dark:text-sky-400 hover:bg-[#DCE2F2] dark:hover:bg-[#292E47]"
                      title="Open official link"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => startEdit(item)}
                    aria-label={`Edit ${item.title}`}
                    className="rounded-lg border border-[#C5CDE6] dark:border-[#292E47] p-1.5 text-[#586182] dark:text-[#C0CAF5] hover:bg-[#DCE2F2] dark:hover:bg-[#292E47] cursor-pointer"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteDeadline(item.id)}
                    aria-label={`Delete ${item.title}`}
                    className="rounded-lg border border-[#C5CDE6] dark:border-[#292E47] p-1.5 text-[#586182] hover:border-red-500/40 hover:text-red-500 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </section>
      )}
    </div>
  );
}
