"use client";

import { useMemo, useState } from "react";
import {
  Bookmark,
  Briefcase,
  Calendar,
  ExternalLink,
  Eye,
  GraduationCap,
  Presentation,
  Search,
  Sparkles,
  Trash2,
  Trophy,
  X,
} from "lucide-react";
import type { HackathonEvent, OpportunityItem } from "@/lib/types";
import { ResetButton } from "./ResetButton";

interface SavedItemsViewProps {
  savedHackathons: HackathonEvent[];
  onRemoveHackathon: (id: string) => void;
  onAddDeadlineFromHackathon: (event: HackathonEvent) => void;
  savedOpportunities: OpportunityItem[];
  onRemoveOpportunity: (id: string) => void;
  onAddDeadlineFromOpportunity: (opp: OpportunityItem) => void;
}

type SavedBucketFilter =
  | "ALL"
  | "Hackathons"
  | "Internships"
  | "Scholarships"
  | "Workshops"
  | "Other Opportunities";

interface DetailPreview {
  kind: string;
  title: string;
  subtitle: string;
  description: string;
  dates: string;
  link: string | null;
}

export function SavedItemsView({
  savedHackathons,
  onRemoveHackathon,
  onAddDeadlineFromHackathon,
  savedOpportunities,
  onRemoveOpportunity,
  onAddDeadlineFromOpportunity,
}: SavedItemsViewProps) {
  const [preview, setPreview] = useState<DetailPreview | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [bucketFilter, setBucketFilter] = useState<SavedBucketFilter>("ALL");

  const qLower = searchQuery.trim().toLowerCase();

  const filteredHackathons = useMemo(
    () =>
      savedHackathons.filter(
        (h) =>
          !qLower ||
          h.name.toLowerCase().includes(qLower) ||
          h.organizer.toLowerCase().includes(qLower) ||
          h.city.toLowerCase().includes(qLower)
      ),
    [savedHackathons, qLower]
  );

  const filteredOpps = useMemo(
    () =>
      savedOpportunities.filter(
        (o) =>
          !qLower ||
          o.name.toLowerCase().includes(qLower) ||
          o.organizer.toLowerCase().includes(qLower) ||
          o.category.toLowerCase().includes(qLower)
      ),
    [savedOpportunities, qLower]
  );

  const internships = filteredOpps.filter((o) => o.category === "Internships");
  const scholarships = filteredOpps.filter((o) => o.category === "Scholarships");
  const workshops = filteredOpps.filter((o) => o.category === "Workshops");
  const otherOpportunities = filteredOpps.filter(
    (o) =>
      o.category !== "Internships" &&
      o.category !== "Scholarships" &&
      o.category !== "Workshops"
  );

  const totalCount = savedHackathons.length + savedOpportunities.length;

  const handleReset = () => {
    setSearchQuery("");
    setBucketFilter("ALL");
  };

  const renderOpportunityBucket = (
    heading: Exclude<SavedBucketFilter, "ALL" | "Hackathons">,
    Icon: typeof Briefcase,
    items: OpportunityItem[]
  ) => {
    if (bucketFilter !== "ALL" && bucketFilter !== heading) return null;

    return (
      <section className="rounded-xl border border-[#C5CDE6] dark:border-[#292E47] bg-white/95 dark:bg-[#1A1E32]/90 p-4 space-y-3">
        <div className="flex items-center gap-2">
          <Icon className="h-4 w-4 text-emerald-500" />
          <h3 className="text-sm font-bold uppercase tracking-wider text-[#1E243B] dark:text-[#C0CAF5]">
            {heading} ({items.length})
          </h3>
        </div>
        {items.length === 0 ? (
          <p className="text-xs text-[#586182] dark:text-[#7882A6]">
            No saved {heading.toLowerCase()} matching the current filter.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {items.map((item) => (
              <div
                key={item.id}
                className="rounded-lg border border-[#C5CDE6] dark:border-[#292E47] bg-[#E6EAF5] dark:bg-[#131624] p-3 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {item.isDemo && (
                      <span className="rounded border border-[#7048E8]/40 dark:border-[#BB9AF7]/45 bg-[#7048E8]/10 dark:bg-[#BB9AF7]/15 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider text-[#7048E8] dark:text-[#BB9AF7]">
                        DEMO SAMPLE
                      </span>
                    )}
                    <span className="font-mono text-[10px] text-[#0D9488] dark:text-[#73DACA]">
                      {item.category} • {item.mode}
                    </span>
                  </div>
                  <div className="text-sm font-bold text-[#1E243B] dark:text-[#C0CAF5] line-clamp-1">
                    {item.name}
                  </div>
                  <div className="text-xs text-[#586182]">{item.organizer}</div>
                  <div className="font-mono text-[11px] text-[#586182]">
                    {item.importantDates ?? "No date specified"}
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setPreview({
                        kind: item.category,
                        title: item.name,
                        subtitle: item.organizer,
                        description: item.description,
                        dates: item.importantDates ?? "Not specified",
                        link: item.applicationUrl ?? item.officialSourceUrl,
                      })
                    }
                    className="inline-flex items-center gap-1 rounded border border-[#C5CDE6] dark:border-[#292E47] px-2 py-1 text-[11px] font-medium cursor-pointer"
                  >
                    <Eye className="h-3 w-3" />
                    Details
                  </button>
                  {(item.applicationUrl || item.officialSourceUrl) && (
                    <a
                      href={item.applicationUrl ?? item.officialSourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2 py-1 text-[11px] font-semibold text-white"
                    >
                      Official Link
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                  {item.deadlineIso && (
                    <button
                      type="button"
                      onClick={() => onAddDeadlineFromOpportunity(item)}
                      className="inline-flex items-center gap-1 rounded border border-amber-500/40 bg-amber-500/10 px-2 py-1 text-[11px] text-amber-700 dark:text-amber-300 cursor-pointer"
                    >
                      <Calendar className="h-3 w-3" />
                      + Radar
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onRemoveOpportunity(item.id)}
                    aria-label={`Remove ${item.name}`}
                    className="ml-auto rounded border border-[#C5CDE6] dark:border-[#292E47] p-1 text-[#586182] hover:text-red-500 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    );
  };

  return (
    <div className="space-y-5">
      {/* Header + Filter + Reset */}
      <section className="rounded-xl border border-[#C5CDE6] dark:border-[#292E47] bg-[#FFFFFF] dark:bg-[#1A1E32] p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <Bookmark className="h-4 w-4 text-amber-400" />
              <h2 className="text-base sm:text-lg font-bold text-[#1E243B] dark:text-[#C0CAF5]">
                Saved Items — Personal Collection ({totalCount})
              </h2>
            </div>
            <p className="text-xs text-[#586182] dark:text-[#7882A6] mt-0.5">
              Stored locally in this browser via localStorage and not synchronized across devices.
            </p>
          </div>

          <ResetButton onReset={handleReset} />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <div className="sm:col-span-7 relative">
            <Search className="h-4 w-4 text-[#586182] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter saved items by name, organizer, or city..."
              aria-label="Filter saved items"
              className="w-full rounded-lg border border-[#C5CDE6] dark:border-[#292E47] bg-[#E6EAF5] dark:bg-[#131624] pl-9 pr-3 py-2 text-xs text-[#1E243B] dark:text-[#C0CAF5] focus:outline-none focus:border-amber-500"
            />
          </div>
          <select
            aria-label="Filter by saved category"
            value={bucketFilter}
            onChange={(e) => setBucketFilter(e.target.value as SavedBucketFilter)}
            className="sm:col-span-5 rounded-lg border border-[#C5CDE6] dark:border-[#292E47] bg-white dark:bg-[#131624] px-3 py-2 font-mono text-xs text-[#1E243B] dark:text-[#C0CAF5]"
          >
            <option value="ALL">All Categories</option>
            <option value="Hackathons">Hackathons</option>
            <option value="Internships">Internships</option>
            <option value="Scholarships">Scholarships</option>
            <option value="Workshops">Workshops</option>
            <option value="Other Opportunities">Other Opportunities</option>
          </select>
        </div>
      </section>

      {/* 1. Hackathons */}
      {(bucketFilter === "ALL" || bucketFilter === "Hackathons") && (
        <section className="rounded-xl border border-[#C5CDE6] dark:border-[#292E47] bg-white/95 dark:bg-[#1A1E32]/90 p-4 space-y-3">
          <div className="flex items-center gap-2">
            <Trophy className="h-4 w-4 text-amber-400" />
            <h3 className="text-sm font-bold uppercase tracking-wider text-[#1E243B] dark:text-[#C0CAF5]">
              Hackathons ({filteredHackathons.length})
            </h3>
          </div>
          {filteredHackathons.length === 0 ? (
            <p className="text-xs text-[#586182] dark:text-[#7882A6]">
              No saved hackathons matching the current filter.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredHackathons.map((h) => (
                <div
                  key={h.id}
                  className="rounded-lg border border-[#C5CDE6] dark:border-[#292E47] bg-[#E6EAF5] dark:bg-[#131624] p-3 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="font-mono text-[10px] text-sky-500">
                      {h.mode} • {h.city}
                    </div>
                    <div className="text-sm font-bold text-[#1E243B] dark:text-[#C0CAF5] line-clamp-1">
                      {h.name}
                    </div>
                    <div className="text-xs text-[#586182]">{h.organizer}</div>
                    <div className="font-mono text-[11px] text-[#586182]">
                      Deadline: {h.registrationDeadline ?? "Not specified"}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setPreview({
                          kind: "Hackathon",
                          title: h.name,
                          subtitle: h.organizer,
                          description: h.description,
                          dates: h.registrationDeadline ?? "Not specified",
                          link: h.registrationUrl ?? h.officialSourceUrl,
                        })
                      }
                      className="inline-flex items-center gap-1 rounded border border-[#C5CDE6] dark:border-[#292E47] px-2 py-1 text-[11px] font-medium cursor-pointer"
                    >
                      <Eye className="h-3 w-3" />
                      Details
                    </button>
                    {(h.registrationUrl || h.officialSourceUrl) && (
                      <a
                        href={h.registrationUrl ?? h.officialSourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2 py-1 text-[11px] font-semibold text-white"
                      >
                        Official Link
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    {h.registrationDeadlineIso && (
                      <button
                        type="button"
                        onClick={() => onAddDeadlineFromHackathon(h)}
                        className="inline-flex items-center gap-1 rounded border border-amber-500/40 bg-amber-500/10 px-2 py-1 text-[11px] text-amber-700 dark:text-amber-300 cursor-pointer"
                      >
                        <Calendar className="h-3 w-3" />
                        + Radar
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onRemoveHackathon(h.id)}
                      aria-label={`Remove ${h.name}`}
                      className="ml-auto rounded border border-[#C5CDE6] dark:border-[#292E47] p-1 text-[#586182] hover:text-red-500 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* 2-5. Internships, Scholarships, Workshops, Other Opportunities */}
      {renderOpportunityBucket("Internships", Briefcase, internships)}
      {renderOpportunityBucket("Scholarships", GraduationCap, scholarships)}
      {renderOpportunityBucket("Workshops", Presentation, workshops)}
      {renderOpportunityBucket("Other Opportunities", Sparkles, otherOpportunities)}

      {/* Detail Preview Modal */}
      {preview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setPreview(null)}
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
          />
          <div className="relative z-10 w-full max-w-md rounded-2xl border border-[#C5CDE6] dark:border-[#292E47] bg-white dark:bg-[#1A1E32] p-5 space-y-3 shadow-2xl">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="font-mono text-[10px] uppercase text-emerald-500">
                  {preview.kind}
                </span>
                <h4 className="text-base font-bold text-[#1E243B] dark:text-[#C0CAF5]">
                  {preview.title}
                </h4>
                <p className="text-xs text-[#586182]">{preview.subtitle}</p>
              </div>
              <button
                type="button"
                onClick={() => setPreview(null)}
                className="rounded p-1 text-[#586182] hover:bg-[#C5CDE6] dark:hover:bg-[#292E47] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-[#1E243B] dark:text-[#C0CAF5] leading-relaxed">
              {preview.description}
            </p>
            <div className="font-mono text-[11px] text-[#586182]">
              Important Dates: {preview.dates}
            </div>
            {preview.link && (
              <a
                href={preview.link}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-3 py-2 text-xs font-bold text-white"
              >
                <span>Open Official Link</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
