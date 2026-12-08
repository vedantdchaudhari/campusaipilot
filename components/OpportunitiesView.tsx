"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Award,
  Bookmark,
  BookmarkCheck,
  Briefcase,
  Calendar,
  Code2,
  ExternalLink,
  Eye,
  FlaskConical,
  GraduationCap,
  Layers,
  Loader2,
  MapPin,
  Presentation,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { DEMO_OPPORTUNITIES, OPPORTUNITY_QUICK_CHIPS } from "@/lib/sampleData";
import type {
  OpportunitiesResponse,
  OpportunityCategory,
  OpportunityItem,
} from "@/lib/types";
import { EmptyStateIllustration } from "./EmptyStateIllustration";
import { ResetButton } from "./ResetButton";

interface OpportunitiesViewProps {
  demoMode?: boolean;
  onEnableDemoMode?: () => void;
  savedOpportunities: OpportunityItem[];
  onToggleSaveOpportunity: (item: OpportunityItem) => void;
  onAddDeadlineFromOpportunity: (item: OpportunityItem) => void;
  onCheckOpportunityWithRuleTrap: (item: OpportunityItem) => void;
  onRecordRecentlyViewed: (item: OpportunityItem) => void;
}

const CATEGORIES: Array<{
  key: OpportunityCategory;
  short: string;
  Icon: typeof Briefcase;
  queryHint: string;
}> = [
  { key: "Internships", short: "Internships", Icon: Briefcase, queryHint: "Role or skill (e.g., Frontend, Python, ML)" },
  { key: "Scholarships", short: "Scholarships", Icon: GraduationCap, queryHint: "Scholarship or degree (e.g., B.Tech, Merit)" },
  { key: "Workshops", short: "Workshops", Icon: Presentation, queryHint: "Workshop topic (e.g., AI, Cloud, Security)" },
  { key: "Fellowships", short: "Fellowships", Icon: Award, queryHint: "Fellowship track or domain" },
  { key: "Research Opportunities", short: "Research", Icon: FlaskConical, queryHint: "Research area or institute" },
  { key: "Coding Competitions", short: "Coding Contests", Icon: Code2, queryHint: "Contest or algorithm topic" },
  { key: "Student Development Programs", short: "Dev Programs & Communities", Icon: Layers, queryHint: "Program, campus community, or chapter keyword" },
];

export function OpportunitiesView({
  demoMode = false,
  onEnableDemoMode,
  savedOpportunities,
  onToggleSaveOpportunity,
  onAddDeadlineFromOpportunity,
  onCheckOpportunityWithRuleTrap,
  onRecordRecentlyViewed,
}: OpportunitiesViewProps) {
  const [category, setCategory] = useState<OpportunityCategory>("Internships");
  const [query, setQuery] = useState("");
  const [location, setLocation] = useState("");
  const [modeFilter, setModeFilter] = useState<"ALL" | "Online" | "Offline">("ALL");
  const [eduFilter, setEduFilter] = useState<string>("ALL");
  const [openOnly, setOpenOnly] = useState<boolean>(false);

  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<OpportunitiesResponse | null>(null);
  const [selectedItem, setSelectedItem] = useState<OpportunityItem | null>(null);

  const savedIds = useMemo(
    () => new Set(savedOpportunities.map((o) => o.id)),
    [savedOpportunities]
  );

  const fetchCategory = async (
    cat: OpportunityCategory,
    q: string,
    loc: string
  ) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ category: cat });
      if (q.trim()) params.set("q", q.trim());
      if (loc.trim()) params.set("location", loc.trim());
      const res = await fetch(`/api/opportunities?${params.toString()}`);
      if (res.ok) {
        const json = (await res.json()) as OpportunitiesResponse;
        setData(json);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchCategory(category, "", "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category]);

  const filteredItems = useMemo(() => {
    const live = data?.items ?? [];
    const seen = new Set(live.map((i) => i.id));
    const demoForCategory = demoMode
      ? DEMO_OPPORTUNITIES.filter(
          (d) => d.category === category && !seen.has(d.id)
        )
      : [];
    const raw = [...demoForCategory, ...live];
    return raw.filter((item) => {
      if (openOnly && item.registrationStatus !== "Open for Registration") {
        return false;
      }
      if (
        modeFilter === "Online" &&
        item.mode !== "Online" &&
        item.mode !== "Hybrid"
      ) {
        return false;
      }
      if (
        modeFilter === "Offline" &&
        item.mode !== "Offline" &&
        item.mode !== "Hybrid"
      ) {
        return false;
      }
      if (category === "Scholarships" && eduFilter !== "ALL") {
        const text = `${item.name} ${item.eligibility.join(" ")}`.toLowerCase();
        if (!text.includes(eduFilter.toLowerCase())) return false;
      }
      return true;
    });
  }, [data, demoMode, openOnly, modeFilter, eduFilter, category]);

  const handleReset = () => {
    setQuery("");
    setLocation("");
    setModeFilter("ALL");
    setEduFilter("ALL");
    setOpenOnly(false);
    void fetchCategory(category, "", "");
  };

  const activeCategoryMeta =
    CATEGORIES.find((c) => c.key === category) ?? CATEGORIES[0];

  const googleFallbackUrl = `https://www.google.com/search?q=${encodeURIComponent(
    [
      query,
      location || "India",
      modeFilter !== "ALL" ? modeFilter : "",
      eduFilter !== "ALL" ? eduFilter : "",
      category,
      "2026 2027 student official apply",
    ]
      .filter(Boolean)
      .join(" ")
  )}`;

  return (
    <div className="space-y-5">
      {/* Category Selector & Header */}
      <section className="rounded-xl border border-[#C5CDE6] dark:border-[#292E47] bg-[#FFFFFF] dark:bg-[#1A1E32] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-amber-400" />
              <h2 className="text-base sm:text-lg font-bold text-[#1E243B] dark:text-[#C0CAF5]">
                Opportunities — Beyond Hackathons
              </h2>
            </div>
            <p className="text-xs text-[#586182] dark:text-[#7882A6] mt-0.5">
              Live public listings for internships, scholarships, workshops, fellowships, research, and coding contests.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {data && (
              <span className="rounded border border-emerald-500/35 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] text-emerald-700 dark:text-emerald-300">
                {data.sourcesUsed.length > 0
                  ? `Live: ${data.sourcesUsed.join(" + ")}`
                  : "Offline"}
              </span>
            )}
            <ResetButton onReset={handleReset} />
          </div>
        </div>

        {/* 7 Independent Category Tabs */}
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map(({ key, short, Icon }) => {
            const active = category === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setCategory(key);
                  setModeFilter("ALL");
                  setEduFilter("ALL");
                  setOpenOnly(false);
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                  active
                    ? "border-[#3B5BDB] dark:border-[#7AA2F7] bg-[#3B5BDB]/12 dark:bg-[#7AA2F7]/15 text-[#3B5BDB] dark:text-[#7AA2F7]"
                    : "border-[#C5CDE6] dark:border-[#292E47] bg-[#E6EAF5] dark:bg-[#131624] text-[#586182] dark:text-[#7882A6] hover:border-[#7AA2F7]/50"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{short}</span>
              </button>
            );
          })}
        </div>

        {/* 1-Click Quick Opportunity Starters */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-mono text-[10px] uppercase tracking-wider text-[#7048E8] dark:text-[#BB9AF7] mr-1">
            Quick Starters:
          </span>
          {OPPORTUNITY_QUICK_CHIPS.map((chip) => (
            <button
              key={chip.id}
              type="button"
              onClick={() => {
                setCategory(chip.category);
                setQuery(chip.query);
                setLocation(chip.location);
                setModeFilter("ALL");
                setEduFilter("ALL");
                setOpenOnly(false);
                void fetchCategory(chip.category, chip.query, chip.location);
              }}
              className="rounded-full border border-[#7048E8]/35 dark:border-[#BB9AF7]/40 bg-[#7048E8]/10 dark:bg-[#BB9AF7]/12 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#7048E8] dark:text-[#BB9AF7] hover:opacity-90 cursor-pointer"
            >
              {chip.label}
            </button>
          ))}
          {!demoMode && onEnableDemoMode && (
            <button
              type="button"
              onClick={onEnableDemoMode}
              className="ml-auto rounded-full border border-[#0D9488]/40 dark:border-[#73DACA]/40 bg-[#5EEAD4]/20 dark:bg-[#73DACA]/12 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#0D9488] dark:text-[#73DACA] hover:opacity-90 cursor-pointer"
            >
              + Show Demo Opportunities
            </button>
          )}
        </div>

        {/* Category-Specific Search & Filters */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void fetchCategory(category, query, location);
          }}
          className="grid grid-cols-1 md:grid-cols-12 gap-2.5"
        >
          <div className="md:col-span-5 relative">
            <Search className="h-4 w-4 text-[#586182] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={activeCategoryMeta.queryHint}
              className="w-full rounded-lg border border-[#C5CDE6] dark:border-[#292E47] bg-[#E6EAF5] dark:bg-[#131624] pl-9 pr-3 py-2 text-xs sm:text-sm text-[#1E243B] dark:text-[#C0CAF5] focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="md:col-span-3 relative">
            <MapPin className="h-4 w-4 text-[#586182] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Location (optional)"
              className="w-full rounded-lg border border-[#C5CDE6] dark:border-[#292E47] bg-[#E6EAF5] dark:bg-[#131624] pl-9 pr-3 py-2 text-xs sm:text-sm text-[#1E243B] dark:text-[#C0CAF5] focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="md:col-span-4 flex flex-wrap sm:flex-nowrap gap-2">
            <select
              aria-label="Mode filter"
              value={modeFilter}
              onChange={(e) =>
                setModeFilter(e.target.value as "ALL" | "Online" | "Offline")
              }
              className="rounded-lg border border-[#C5CDE6] dark:border-[#292E47] bg-white dark:bg-[#131624] px-2.5 py-2 font-mono text-xs text-[#1E243B] dark:text-[#C0CAF5]"
            >
              <option value="ALL">All Modes</option>
              <option value="Online">
                {category === "Internships" ? "Remote / Online" : "Online"}
              </option>
              <option value="Offline">
                {category === "Internships" ? "On-site / Offline" : "Offline"}
              </option>
            </select>

            {category === "Scholarships" && (
              <select
                aria-label="Education level filter"
                value={eduFilter}
                onChange={(e) => setEduFilter(e.target.value)}
                className="rounded-lg border border-[#C5CDE6] dark:border-[#292E47] bg-white dark:bg-[#131624] px-2.5 py-2 font-mono text-xs text-[#1E243B] dark:text-[#C0CAF5]"
              >
                <option value="ALL">All Levels</option>
                <option value="Undergraduate">Undergraduate</option>
                <option value="Engineering">Engineering</option>
                <option value="Postgraduate">Postgraduate</option>
              </select>
            )}

            <button
              type="button"
              onClick={() => setOpenOnly((v) => !v)}
              className={`rounded-lg border px-2.5 py-2 font-mono text-xs font-medium cursor-pointer shrink-0 ${
                openOnly
                  ? "border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                  : "border-[#C5CDE6] dark:border-[#292E47] text-[#586182] dark:text-[#C0CAF5]"
              }`}
            >
              Open Only
            </button>

            <button
              type="submit"
              disabled={loading}
              className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg bg-[#3B5BDB] dark:bg-[#7AA2F7] hover:opacity-95 px-3.5 py-2 text-xs font-bold text-white dark:text-[#131624] cursor-pointer"
            >
              {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Search className="h-3.5 w-3.5" />}
              <span>Find</span>
            </button>
          </div>
        </form>
      </section>

      {/* Results Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-bold uppercase tracking-wider text-[#1E243B] dark:text-[#C0CAF5]">
          {category} ({filteredItems.length})
        </h3>
        <a
          href={googleFallbackUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#C5CDE6] dark:border-[#292E47] bg-white dark:bg-[#131624] px-2.5 py-1 font-mono text-[11px] text-[#1E243B] dark:text-[#C0CAF5] hover:border-sky-500/50"
        >
          <span>Google Search Fallback</span>
          <ExternalLink className="h-3 w-3" />
        </a>
      </div>

      {/* Results Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-60 rounded-xl border border-[#C5CDE6] dark:border-[#292E47] bg-white/70 dark:bg-[#1A1E32]/70 animate-pulse"
            />
          ))}
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#C5CDE6] dark:border-[#292E47] bg-[#FFFFFF]/70 dark:bg-[#1A1E32]/70 p-8 text-center space-y-3">
          <EmptyStateIllustration variant="search" />
          <p className="text-sm font-semibold text-[#1E243B] dark:text-[#C0CAF5]">
            No live {category.toLowerCase()} matched your current filters.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            {!demoMode && onEnableDemoMode && (
              <button
                type="button"
                onClick={onEnableDemoMode}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#7048E8]/40 dark:border-[#BB9AF7]/45 bg-[#7048E8]/10 dark:bg-[#BB9AF7]/15 px-4 py-2 text-xs font-bold text-[#7048E8] dark:text-[#BB9AF7] cursor-pointer"
              >
                Show Demo Opportunities
              </button>
            )}
            <a
              href={googleFallbackUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0D9488] dark:bg-[#73DACA] hover:opacity-90 px-4 py-2 text-xs font-bold text-white dark:text-[#131624]"
            >
              <span>Search {category} on Google</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredItems.map((item) => {
            const isSaved = savedIds.has(item.id);
            return (
              <article
                key={item.id}
                className="flex flex-col justify-between rounded-xl border border-[#C5CDE6] dark:border-[#292E47] bg-white/95 dark:bg-[#1A1E32]/90 p-4 space-y-3"
              >
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {item.isDemo && (
                        <span className="inline-flex items-center rounded border border-[#7048E8]/40 dark:border-[#BB9AF7]/45 bg-[#7048E8]/10 dark:bg-[#BB9AF7]/15 px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#7048E8] dark:text-[#BB9AF7]">
                          DEMO SAMPLE
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 rounded border border-[#0D9488]/35 dark:border-[#73DACA]/35 bg-[#5EEAD4]/20 dark:bg-[#73DACA]/12 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#0D9488] dark:text-[#73DACA]">
                        <ShieldCheck className="h-3 w-3" />
                        {item.verificationTier === "VERIFIED_PUBLIC_FEED"
                          ? item.officialSource
                          : "Search Snippet"}
                      </span>
                    </div>
                    <span className="rounded border border-[#C5CDE6] dark:border-[#292E47] px-2 py-0.5 font-mono text-[10px] text-[#586182] dark:text-[#7882A6]">
                      {item.registrationStatus}
                    </span>
                  </div>

                  <div>
                    <h4 className="text-base font-bold text-[#1E243B] dark:text-[#C0CAF5] line-clamp-2">
                      {item.name}
                    </h4>
                    <p className="text-xs text-[#586182] dark:text-[#7882A6]">
                      {item.organizer}
                    </p>
                  </div>

                  <p className="text-xs text-[#586182] dark:text-[#7882A6] line-clamp-2">
                    {item.description}
                  </p>

                  <div className="rounded-lg border border-[#C5CDE6] dark:border-[#292E47] bg-[#E6EAF5] dark:bg-[#131624] p-2.5 space-y-1 text-[11px] font-mono">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#586182]">Mode / Location:</span>
                      <span className="text-[#1E243B] dark:text-[#C0CAF5] truncate">
                        {item.mode} • {item.location}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#586182]">Dates:</span>
                      <span className="text-[#1E243B] dark:text-[#C0CAF5] truncate">
                        {item.importantDates ?? "See official page"}
                      </span>
                    </div>
                    {item.rewardOrStipend && (
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[#586182]">Reward / Stipend:</span>
                        <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                          {item.rewardOrStipend}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-1">
                    {item.eligibility.slice(0, 3).map((el) => (
                      <span
                        key={el}
                        className="rounded border border-[#C5CDE6] dark:border-[#292E47] bg-[#DCE2F2] dark:bg-[#131624] px-1.5 py-0.5 font-mono text-[10px] text-[#586182] dark:text-[#C0CAF5]"
                      >
                        {el}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-[#C5CDE6] dark:border-[#292E47] space-y-2">
                  <div className="grid grid-cols-3 gap-1.5">
                    {item.applicationUrl ? (
                      <a
                        href={item.applicationUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-2 py-1.5 text-[11px] font-bold text-white"
                      >
                        <span>Apply</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    ) : (
                      <span className="inline-flex items-center justify-center rounded-lg border border-[#C5CDE6] dark:border-[#292E47] px-2 py-1.5 text-[10px] text-[#586182]">
                        No Link
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setSelectedItem(item);
                        onRecordRecentlyViewed(item);
                      }}
                      className="inline-flex items-center justify-center gap-1 rounded-lg border border-[#C5CDE6] dark:border-[#292E47] px-2 py-1.5 text-[11px] font-semibold text-[#1E243B] dark:text-[#C0CAF5] hover:bg-[#DCE2F2] dark:hover:bg-[#292E47] cursor-pointer"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>Details</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleSaveOpportunity(item)}
                      className={`inline-flex items-center justify-center gap-1 rounded-lg border px-2 py-1.5 text-[11px] font-semibold cursor-pointer ${
                        isSaved
                          ? "border-amber-500/50 bg-amber-500/15 text-amber-700 dark:text-amber-300"
                          : "border-[#C5CDE6] dark:border-[#292E47] text-[#1E243B] dark:text-[#C0CAF5] hover:bg-[#DCE2F2] dark:hover:bg-[#292E47]"
                      }`}
                    >
                      {isSaved ? (
                        <>
                          <BookmarkCheck className="h-3.5 w-3.5" />
                          <span>Saved</span>
                        </>
                      ) : (
                        <>
                          <Bookmark className="h-3.5 w-3.5" />
                          <span>Save</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => onCheckOpportunityWithRuleTrap(item)}
                      className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg border border-indigo-500/40 bg-indigo-500/10 hover:bg-indigo-500/20 px-2.5 py-1.5 font-mono text-[10px] font-bold text-indigo-700 dark:text-indigo-300 cursor-pointer"
                    >
                      <ShieldAlert className="h-3 w-3" />
                      <span>Verify with RuleTrap</span>
                    </button>
                    {item.deadlineIso && (
                      <button
                        type="button"
                        onClick={() => onAddDeadlineFromOpportunity(item)}
                        className="inline-flex items-center justify-center gap-1 rounded-lg border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 px-2.5 py-1.5 font-mono text-[10px] font-bold text-amber-700 dark:text-amber-300 cursor-pointer"
                      >
                        <Calendar className="h-3 w-3" />
                        <span>+ Radar</span>
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Opportunity Details Modal */}
      {selectedItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setSelectedItem(null)}
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
          />
          <div className="relative z-10 w-full max-w-lg rounded-2xl border border-[#C5CDE6] dark:border-[#292E47] bg-white dark:bg-[#1A1E32] p-5 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="font-mono text-[10px] uppercase text-emerald-500 font-semibold">
                  {selectedItem.category} • {selectedItem.officialSource}
                </span>
                <h3 className="text-lg font-bold text-[#1E243B] dark:text-[#C0CAF5]">
                  {selectedItem.name}
                </h3>
                <p className="text-xs text-[#586182]">{selectedItem.organizer}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                className="rounded p-1 text-[#586182] hover:bg-[#C5CDE6] dark:hover:bg-[#292E47] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs sm:text-sm text-[#1E243B] dark:text-[#C0CAF5]">
              {selectedItem.description}
            </p>
            <div className="rounded-lg border border-[#C5CDE6] dark:border-[#292E47] bg-[#E6EAF5] dark:bg-[#131624] p-3 text-xs space-y-1">
              <div>
                <span className="font-semibold">Location / Mode: </span>
                {selectedItem.mode} ({selectedItem.location})
              </div>
              <div>
                <span className="font-semibold">Important Dates: </span>
                {selectedItem.importantDates ?? "Not specified"}
              </div>
              <div>
                <span className="font-semibold">Eligibility: </span>
                {selectedItem.eligibility.join(", ")}
              </div>
              <div>
                <span className="font-semibold">Verified At: </span>
                {new Date(selectedItem.lastVerifiedAt).toLocaleString()}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {selectedItem.applicationUrl && (
                <a
                  href={selectedItem.applicationUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-3 py-2 text-xs font-bold text-white"
                >
                  <span>Open Official Application</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
              <button
                type="button"
                onClick={() => {
                  onCheckOpportunityWithRuleTrap(selectedItem);
                  setSelectedItem(null);
                }}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-indigo-500/40 bg-indigo-500/10 px-3 py-2 text-xs font-bold text-indigo-700 dark:text-indigo-300 cursor-pointer"
              >
                <ShieldAlert className="h-3.5 w-3.5" />
                <span>Verify with RuleTrap</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
