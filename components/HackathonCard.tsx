"use client";

import {
  Bookmark,
  BookmarkCheck,
  Calendar,
  Clock,
  ExternalLink,
  Eye,
  Globe,
  MapPin,
  ShieldAlert,
  ShieldCheck,
  Trophy,
  Users,
} from "lucide-react";
import type { HackathonEvent } from "@/lib/types";

interface HackathonCardProps {
  event: HackathonEvent;
  isSaved: boolean;
  onToggleSave: (event: HackathonEvent) => void;
  onViewDetails: (event: HackathonEvent) => void;
  onCheckWithRuleTrap: (event: HackathonEvent) => void;
  onAddDeadline?: (event: HackathonEvent) => void;
  checkingRuleTrapId?: string | null;
}

export function HackathonCard({
  event,
  isSaved,
  onToggleSave,
  onViewDetails,
  onCheckWithRuleTrap,
  onAddDeadline,
  checkingRuleTrapId,
}: HackathonCardProps) {
  const isVerifiedFeed = event.verificationTier === "VERIFIED_PUBLIC_FEED";
  const isChecking = checkingRuleTrapId === event.id;

  const regBadgeClass =
    event.registrationStatus === "Open for Registration"
      ? "border-[#73DACA]/40 bg-[#5EEAD4]/25 dark:bg-[#73DACA]/15 text-[#0D9488] dark:text-[#73DACA]"
      : event.registrationStatus === "Upcoming"
        ? "border-[#7AA2F7]/40 bg-[#7AA2F7]/15 text-[#3B5BDB] dark:text-[#7AA2F7]"
        : event.registrationStatus === "Closed"
          ? "border-[#F7768E]/40 bg-[#FDA4AF]/20 dark:bg-[#F7768E]/12 text-[#E11D48] dark:text-[#F7768E]"
          : "border-[#E0AF68]/40 bg-[#FDE68A]/25 dark:bg-[#E0AF68]/12 text-[#B45309] dark:text-[#E0AF68]";

  const modeBadgeClass =
    event.mode === "Online"
      ? "border-[#7048E8]/40 dark:border-[#BB9AF7]/40 bg-[#7048E8]/10 dark:bg-[#BB9AF7]/12 text-[#7048E8] dark:text-[#BB9AF7]"
      : event.mode === "Offline"
        ? "border-[#E0AF68]/40 bg-[#FDE68A]/20 dark:bg-[#E0AF68]/12 text-[#B45309] dark:text-[#E0AF68]"
        : event.mode === "Hybrid"
          ? "border-[#7AA2F7]/40 bg-[#7AA2F7]/12 text-[#3B5BDB] dark:text-[#7AA2F7]"
          : "border-[#C5CDE6] dark:border-[#292E47] bg-[#E6EAF5] dark:bg-[#131624] text-[#586182] dark:text-[#7882A6]";

  return (
    <article className="flex flex-col justify-between rounded-xl border border-[#C5CDE6] dark:border-[#292E47] bg-[#FFFFFF] dark:bg-[#1A1E32] p-4 shadow-xs hover:border-[#3B5BDB]/60 dark:hover:border-[#7AA2F7]/60 transition-all">
      <div className="space-y-3">
        {/* Top Badges */}
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {event.isDemo && (
              <span className="inline-flex items-center rounded border border-[#7048E8]/40 dark:border-[#BB9AF7]/45 bg-[#7048E8]/10 dark:bg-[#BB9AF7]/15 px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#7048E8] dark:text-[#BB9AF7]">
                DEMO SAMPLE
              </span>
            )}
            <span
              className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                isVerifiedFeed
                  ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                  : "border-amber-500/35 bg-amber-500/10 text-amber-700 dark:text-amber-300"
              }`}
            >
              <ShieldCheck className="h-3 w-3" />
              {isVerifiedFeed ? `Verified • ${event.sourcePlatform}` : "Search Snippet • Verify"}
            </span>

            <span
              className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold ${modeBadgeClass}`}
            >
              {event.mode === "Online" ? (
                <Globe className="h-2.5 w-2.5" />
              ) : (
                <MapPin className="h-2.5 w-2.5" />
              )}
              {event.mode}
            </span>

            {event.closingSoon && (
              <span className="inline-flex items-center gap-1 rounded border border-red-500/45 bg-red-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-red-600 dark:text-red-400 animate-pulse">
                <Clock className="h-2.5 w-2.5" />
                CLOSING SOON
              </span>
            )}
          </div>

          <span
            className={`inline-flex items-center rounded border px-2 py-0.5 font-mono text-[10px] font-semibold ${regBadgeClass}`}
          >
            {event.registrationStatus}
          </span>
        </div>

        {/* Title & Organizer */}
        <div>
          <h3 className="text-base font-bold text-[#1E243B] dark:text-[#C0CAF5] leading-snug line-clamp-2">
            {event.name}
          </h3>
          <p className="text-xs text-[#586182] dark:text-[#7882A6] mt-0.5">
            Organized by{" "}
            <span className="font-medium text-[#1E243B] dark:text-[#C0CAF5]">
              {event.organizer}
            </span>
          </p>
        </div>

        {/* Description */}
        <p className="text-xs text-[#586182] dark:text-[#7882A6] leading-relaxed line-clamp-2">
          {event.description}
        </p>

        {/* Metadata Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 rounded-lg border border-[#C5CDE6] dark:border-[#292E47] bg-[#E6EAF5]/80 dark:bg-[#131624]/70 p-2.5 text-xs">
          <div className="flex items-start gap-1.5">
            <MapPin className="h-3.5 w-3.5 shrink-0 mt-0.5 text-sky-500" />
            <div className="min-w-0">
              <div className="font-mono text-[10px] uppercase text-[#586182]">City &amp; Venue</div>
              <div className="text-[#1E243B] dark:text-[#C0CAF5] truncate">
                {event.venue ? `${event.city} — ${event.venue}` : event.city}
              </div>
            </div>
          </div>

          <div className="flex items-start gap-1.5">
            <Calendar className="h-3.5 w-3.5 shrink-0 mt-0.5 text-indigo-400" />
            <div className="min-w-0">
              <div className="font-mono text-[10px] uppercase text-[#586182]">Start Date</div>
              <div className="text-[#1E243B] dark:text-[#C0CAF5] truncate">
                {event.startDate ?? "See official page"}
              </div>
            </div>
          </div>

          <div className="flex items-start gap-1.5">
            <Clock className="h-3.5 w-3.5 shrink-0 mt-0.5 text-amber-500" />
            <div className="min-w-0">
              <div className="font-mono text-[10px] uppercase text-[#586182]">
                Registration Deadline
              </div>
              <div className="text-[#1E243B] dark:text-[#C0CAF5] truncate">
                {event.registrationDeadline ?? "Not specified"}
                {event.deadlineLabel ? ` (${event.deadlineLabel})` : ""}
              </div>
            </div>
          </div>

          <div className="flex items-start gap-1.5">
            <Users className="h-3.5 w-3.5 shrink-0 mt-0.5 text-[#586182]" />
            <div className="min-w-0">
              <div className="font-mono text-[10px] uppercase text-[#586182]">
                Participation
              </div>
              <div className="text-[#1E243B] dark:text-[#C0CAF5] truncate">
                {event.maxTeamSize === 1
                  ? "Individual"
                  : event.teamSizeLabel
                    ? `Team (${event.teamSizeLabel})`
                    : "See official rules"}
              </div>
            </div>
          </div>

          {event.prizePool && (
            <div className="flex items-start gap-1.5 sm:col-span-2">
              <Trophy className="h-3.5 w-3.5 shrink-0 mt-0.5 text-emerald-500" />
              <div className="min-w-0">
                <span className="font-mono text-[10px] uppercase text-[#586182] mr-2">
                  Verified Prize Pool:
                </span>
                <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                  {event.prizePool}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Eligibility & Source */}
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-1">
            {event.eligibility.slice(0, 3).map((tag) => (
              <span
                key={tag}
                className="rounded border border-[#C5CDE6] dark:border-[#292E47] bg-[#DCE2F2] dark:bg-[#131624] px-1.5 py-0.5 font-mono text-[10px] text-[#586182] dark:text-[#C0CAF5]"
              >
                {tag}
              </span>
            ))}
            {event.isFree === true && event.prizePool && (
              <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[10px] text-emerald-700 dark:text-emerald-300">
                Free Entry
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#586182] dark:text-[#7882A6] font-mono">
            <a
              href={event.officialSourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-sky-600 dark:text-sky-400 hover:underline"
            >
              <span>Official Source ({event.sourcePlatform})</span>
              <ExternalLink className="h-3 w-3" />
            </a>
            <span>
              Verified: {new Date(event.lastVerifiedAt).toLocaleDateString()}
            </span>
          </div>
        </div>
      </div>

      {/* Card Actions */}
      <div className="mt-4 pt-3 border-t border-[#C5CDE6] dark:border-[#292E47] space-y-2">
        <div className="grid grid-cols-3 gap-2">
          {event.registrationUrl ? (
            <a
              href={event.registrationUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#0D9488] dark:bg-[#73DACA] hover:opacity-90 px-2.5 py-2 text-[11px] font-bold text-white dark:text-[#131624] transition-colors text-center"
            >
              <span>REGISTER NOW</span>
              <ExternalLink className="h-3 w-3 shrink-0" />
            </a>
          ) : (
            <span className="inline-flex items-center justify-center rounded-lg border border-[#C5CDE6] dark:border-[#292E47] bg-[#DCE2F2] dark:bg-[#131624] px-2 py-2 text-[10px] font-medium text-[#586182] text-center">
              Registration link not available yet.
            </span>
          )}

          <button
            type="button"
            onClick={() => onViewDetails(event)}
            className="inline-flex items-center justify-center gap-1 rounded-lg border border-[#C5CDE6] dark:border-[#292E47] bg-white dark:bg-[#131624] px-2.5 py-2 text-[11px] font-semibold text-[#1E243B] dark:text-[#C0CAF5] hover:bg-[#DCE2F2] dark:hover:bg-[#292E47] transition-colors cursor-pointer"
          >
            <Eye className="h-3.5 w-3.5" />
            <span>VIEW DETAILS</span>
          </button>

          <button
            type="button"
            onClick={() => onToggleSave(event)}
            className={`inline-flex items-center justify-center gap-1 rounded-lg border px-2.5 py-2 text-[11px] font-semibold transition-colors cursor-pointer ${
              isSaved
                ? "border-amber-500/50 bg-amber-500/15 text-amber-700 dark:text-amber-300"
                : "border-[#C5CDE6] dark:border-[#292E47] bg-white dark:bg-[#131624] text-[#1E243B] dark:text-[#C0CAF5] hover:bg-[#DCE2F2] dark:hover:bg-[#292E47]"
            }`}
          >
            {isSaved ? (
              <>
                <BookmarkCheck className="h-3.5 w-3.5" />
                <span>SAVED</span>
              </>
            ) : (
              <>
                <Bookmark className="h-3.5 w-3.5" />
                <span>SAVE EVENT</span>
              </>
            )}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isChecking}
            onClick={() => onCheckWithRuleTrap(event)}
            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#7048E8]/40 dark:border-[#BB9AF7]/40 bg-[#7048E8]/10 dark:bg-[#BB9AF7]/15 hover:opacity-90 px-3 py-2 font-mono text-[11px] font-bold text-[#7048E8] dark:text-[#BB9AF7] transition-colors cursor-pointer disabled:opacity-50"
          >
            <ShieldAlert className="h-3.5 w-3.5" />
            <span>
              {isChecking
                ? "LOADING RULES..."
                : "CHECK WITH RULETRAP CHECKER"}
            </span>
          </button>

          {onAddDeadline && event.registrationDeadlineIso && (
            <button
              type="button"
              onClick={() => onAddDeadline(event)}
              title="Add registration deadline to Deadline Radar"
              className="inline-flex items-center justify-center gap-1 rounded-lg border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 px-2.5 py-2 font-mono text-[10px] font-bold text-amber-700 dark:text-amber-300 transition-colors cursor-pointer"
            >
              <Calendar className="h-3.5 w-3.5" />
              <span>+ Radar</span>
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
