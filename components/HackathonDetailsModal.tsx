"use client";

import { useEffect, useState } from "react";
import {
  BellPlus,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  Loader2,
  MapPin,
  ShieldAlert,
  Trophy,
  X,
} from "lucide-react";
import type { HackathonEvent, HackathonInterestNote } from "@/lib/types";

interface HackathonDetailsModalProps {
  event: HackathonEvent | null;
  onClose: () => void;
  onCheckWithRuleTrap: (event: HackathonEvent, extraDetails?: string | null) => void;
  existingNote?: HackathonInterestNote;
  onSaveInterestNote: (note: HackathonInterestNote) => void;
}

export function HackathonDetailsModal({
  event,
  onClose,
  onCheckWithRuleTrap,
  existingNote,
  onSaveInterestNote,
}: HackathonDetailsModalProps) {
  const [extraDetails, setExtraDetails] = useState<string | null>(null);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [savedConfirm, setSavedConfirm] = useState(false);

  useEffect(() => {
    if (!event) return;
    setName(existingNote?.name ?? "");
    setEmail(existingNote?.email ?? "");
    setSavedConfirm(false);
    setExtraDetails(null);

    if (event.sourcePlatform === "Unstop" && event.sourceRecordId) {
      setLoadingDetails(true);
      fetch(
        `/api/hackathons/detail?source=${encodeURIComponent(event.sourcePlatform)}&id=${encodeURIComponent(event.sourceRecordId)}`
      )
        .then((res) => (res.ok ? res.json() : null))
        .then((data: { detailsText?: string | null } | null) => {
          setExtraDetails(data?.detailsText ?? null);
        })
        .catch(() => {
          setExtraDetails(null);
        })
        .finally(() => setLoadingDetails(false));
    }
  }, [event, existingNote]);

  if (!event) return null;

  const handleSaveReminder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    onSaveInterestNote({
      eventId: event.id,
      eventName: event.name,
      name: name.trim(),
      email: email.trim(),
      savedAt: new Date().toISOString(),
    });
    setSavedConfirm(true);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/70 backdrop-blur-xs"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label={event.name}
        className="relative z-10 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#C5CDE6] dark:border-[#292E47] bg-white dark:bg-[#1A1E32] p-5 sm:p-6 shadow-2xl space-y-5"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                {event.sourcePlatform}
              </span>
              <span className="rounded border border-[#C5CDE6] dark:border-[#292E47] px-2 py-0.5 font-mono text-[10px] text-[#586182] dark:text-[#C0CAF5]">
                {event.mode}
              </span>
              <span className="rounded border border-[#C5CDE6] dark:border-[#292E47] px-2 py-0.5 font-mono text-[10px] text-[#586182] dark:text-[#C0CAF5]">
                {event.registrationStatus}
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-[#1E243B] dark:text-[#C0CAF5]">
              {event.name}
            </h2>
            <p className="text-xs text-[#586182] dark:text-[#7882A6]">
              Organizer: <span className="font-semibold text-[#1E243B] dark:text-[#C0CAF5]">{event.organizer}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close details modal"
            className="rounded-lg p-1.5 text-[#586182] hover:bg-[#DCE2F2] dark:hover:bg-[#292E47] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Core Verified Fields */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-[#C5CDE6] dark:border-[#292E47] bg-[#E6EAF5] dark:bg-[#131624] p-3.5 text-xs">
          <div className="flex items-start gap-2">
            <MapPin className="h-4 w-4 text-sky-500 shrink-0 mt-0.5" />
            <div>
              <div className="font-mono text-[10px] uppercase text-[#586182]">City &amp; Venue</div>
              <div className="text-[#1E243B] dark:text-[#C0CAF5]">
                {event.venue ? `${event.city} — ${event.venue}` : event.city}
              </div>
            </div>
          </div>

          <div className="flex items-start gap-2">
            <Calendar className="h-4 w-4 text-indigo-400 shrink-0 mt-0.5" />
            <div>
              <div className="font-mono text-[10px] uppercase text-[#586182]">Event Start Date</div>
              <div className="text-[#1E243B] dark:text-[#C0CAF5]">
                {event.startDate ?? "Not specified by organizer"}
              </div>
            </div>
          </div>

          <div className="flex items-start gap-2">
            <Clock className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
            <div>
              <div className="font-mono text-[10px] uppercase text-[#586182]">Registration Deadline</div>
              <div className="text-[#1E243B] dark:text-[#C0CAF5]">
                {event.registrationDeadline ?? "Not specified by organizer"}
                {event.deadlineLabel ? ` (${event.deadlineLabel})` : ""}
              </div>
            </div>
          </div>

          <div className="flex items-start gap-2">
            <Trophy className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
            <div>
              <div className="font-mono text-[10px] uppercase text-[#586182]">Prize Pool</div>
              <div className="text-[#1E243B] dark:text-[#C0CAF5]">
                {event.prizePool ?? "Not verified / not published"}
              </div>
            </div>
          </div>
        </div>

        {/* Description & Fetched Organizer Details */}
        <div className="space-y-2">
          <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#586182] dark:text-[#7882A6]">
            Official Description &amp; Rules
          </h3>
          <p className="text-xs sm:text-sm text-[#1E243B] dark:text-[#C0CAF5] leading-relaxed">
            {event.description}
          </p>
          {loadingDetails && (
            <div className="flex items-center gap-2 text-xs text-[#586182]">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <span>Fetching live organizer notice details...</span>
            </div>
          )}
          {extraDetails && (
            <div className="rounded-lg border border-[#C5CDE6] dark:border-[#292E47] bg-[#E6EAF5] dark:bg-[#131624]/60 p-3 text-xs text-[#1E243B] dark:text-[#C0CAF5] leading-relaxed max-h-48 overflow-y-auto">
              {extraDetails}
            </div>
          )}
        </div>

        {/* Eligibility */}
        <div className="space-y-1.5">
          <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#586182] dark:text-[#7882A6]">
            Eligibility &amp; Team Constraints
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {event.eligibility.map((item) => (
              <span
                key={item}
                className="rounded border border-[#C5CDE6] dark:border-[#292E47] bg-[#DCE2F2] dark:bg-[#131624] px-2 py-0.5 font-mono text-[11px] text-[#1E243B] dark:text-[#C0CAF5]"
              >
                {item}
              </span>
            ))}
            {event.teamSizeLabel && (
              <span className="rounded border border-[#C5CDE6] dark:border-[#292E47] bg-[#DCE2F2] dark:bg-[#131624] px-2 py-0.5 font-mono text-[11px] text-[#1E243B] dark:text-[#C0CAF5]">
                Team: {event.teamSizeLabel}
              </span>
            )}
          </div>
        </div>

        {/* Primary Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-2.5">
          {event.registrationUrl ? (
            <a
              href={event.registrationUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-4 py-2.5 text-xs font-bold text-white transition-colors"
            >
              <span>REGISTER NOW (OFFICIAL PAGE)</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          ) : (
            <div className="flex-1 rounded-lg border border-[#C5CDE6] dark:border-[#292E47] bg-[#DCE2F2] dark:bg-[#131624] px-4 py-2.5 text-xs font-medium text-[#586182] text-center">
              Registration link not available yet.
            </div>
          )}

          <button
            type="button"
            onClick={() => onCheckWithRuleTrap(event, extraDetails)}
            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-indigo-500/50 bg-indigo-500/15 hover:bg-indigo-500/25 px-4 py-2.5 font-mono text-xs font-bold text-indigo-700 dark:text-indigo-300 transition-colors cursor-pointer"
          >
            <ShieldAlert className="h-4 w-4" />
            <span>CHECK ELIGIBILITY WITH RULETRAP</span>
          </button>
        </div>

        {/* Optional Local Interest Reminder Form */}
        <form
          onSubmit={handleSaveReminder}
          className="rounded-xl border border-[#C5CDE6] dark:border-[#292E47] bg-[#E6EAF5]/70 dark:bg-[#131624]/80 p-3.5 space-y-2.5"
        >
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1E243B] dark:text-[#C0CAF5]">
            <BellPlus className="h-3.5 w-3.5 text-amber-500" />
            <span>Save Personal Interest Reminder (Local Browser Only)</span>
          </div>
          <p className="text-[11px] text-amber-700 dark:text-amber-300/90 leading-snug">
            Disclaimer: Saving your name and email here stores a personal reminder in your browser&apos;s localStorage only. It does NOT count as official event registration.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your Name"
              required
              className="rounded-lg border border-[#C5CDE6] dark:border-[#292E47] bg-white dark:bg-[#131624] px-3 py-1.5 text-xs text-[#1E243B] dark:text-[#C0CAF5] focus:outline-none focus:border-indigo-500"
            />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Your Email"
              required
              className="rounded-lg border border-[#C5CDE6] dark:border-[#292E47] bg-white dark:bg-[#131624] px-3 py-1.5 text-xs text-[#1E243B] dark:text-[#C0CAF5] focus:outline-none focus:border-indigo-500"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1 rounded-lg border border-[#C5CDE6] dark:border-[#292E47] bg-[#3B5BDB] dark:bg-[#7AA2F7] px-3 py-1.5 text-xs font-semibold text-white dark:text-[#131624] hover:opacity-90 cursor-pointer"
            >
              {savedConfirm ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                  <span>Reminder Saved</span>
                </>
              ) : (
                <span>Save Reminder</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
