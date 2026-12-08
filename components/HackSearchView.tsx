"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Compass,
  ExternalLink,
  Filter,
  Globe,
  Loader2,
  MapPin,
  Navigation,
  Search,
  Sparkles,
} from "lucide-react";
import {
  buildGoogleHackathonSearchUrl,
  filterHackathons,
  sortHackathons,
} from "@/lib/hackSearch";
import { DEMO_HACKATHONS } from "@/lib/sampleData";
import type {
  HackathonEvent,
  HackathonFilterKey,
  HackathonInterestNote,
  HackathonMode,
  HackathonSearchResponse,
  HackathonSortBy,
} from "@/lib/types";
import { EmptyStateIllustration } from "./EmptyStateIllustration";
import { HackathonCard } from "./HackathonCard";
import { HackathonDetailsModal } from "./HackathonDetailsModal";
import { ResetButton } from "./ResetButton";

interface HackSearchViewProps {
  demoMode?: boolean;
  onEnableDemoMode?: () => void;
  savedEvents: HackathonEvent[];
  onToggleSave: (event: HackathonEvent) => void;
  interestNotes: HackathonInterestNote[];
  onSaveInterestNote: (note: HackathonInterestNote) => void;
  onSendToRuleTrap: (event: HackathonEvent, extraDetails?: string | null) => void;
  onAddDeadline?: (event: HackathonEvent) => void;
  onRecordRecentlyViewed?: (event: HackathonEvent) => void;
}

const INDIAN_CITY_OPTIONS = [
  "Pune",
  "Bengaluru",
  "Mumbai",
  "Delhi NCR",
  "Hyderabad",
  "Chennai",
  "Jaipur",
  "Kolkata",
  "Ahmedabad",
  "Nashik",
  "Online",
] as const;

const FILTER_OPTIONS: Array<{ key: HackathonFilterKey; label: string }> = [
  { key: "open", label: "Registration Open" },
  { key: "upcoming", label: "Upcoming" },
  { key: "online", label: "Online" },
  { key: "offline", label: "Offline" },
  { key: "free", label: "Free Registration" },
  { key: "individual", label: "Individual" },
  { key: "team", label: "Team" },
  { key: "closingSoon", label: "Closing Soon" },
];

const TECH_CATEGORIES = [
  "All Categories",
  "AI / ML",
  "Web / App",
  "Cybersecurity",
  "Cloud",
  "Blockchain",
  "Hardware / IoT",
] as const;

export function HackSearchView({
  demoMode = false,
  onEnableDemoMode,
  savedEvents,
  onToggleSave,
  interestNotes,
  onSaveInterestNote,
  onSendToRuleTrap,
  onAddDeadline,
  onRecordRecentlyViewed,
}: HackSearchViewProps) {
  const [city, setCity] = useState<string>("Pune");
  const [place, setPlace] = useState<string>("");
  const [onlineOnly, setOnlineOnly] = useState<boolean>(false);
  const [nearbyMode, setNearbyMode] = useState<"ALL" | HackathonMode>("ALL");
  const [techCategory, setTechCategory] = useState<string>("All Categories");
  const [regStatusFilter, setRegStatusFilter] = useState<string>("ALL");

  const [activeFilters, setActiveFilters] = useState<HackathonFilterKey[]>([]);
  const [sortBy, setSortBy] = useState<HackathonSortBy>("deadline");

  const [loading, setLoading] = useState<boolean>(false);
  const [geoLoading, setGeoLoading] = useState<boolean>(false);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const [searchResult, setSearchResult] = useState<HackathonSearchResponse | null>(
    null
  );
  const [selectedDetailsEvent, setSelectedDetailsEvent] =
    useState<HackathonEvent | null>(null);
  const [checkingRuleTrapId, setCheckingRuleTrapId] = useState<string | null>(
    null
  );

  const savedIds = useMemo(
    () => new Set(savedEvents.map((e) => e.id)),
    [savedEvents]
  );

  const runSearch = async (
    nextCity: string,
    nextPlace: string,
    nextOnline: boolean
  ) => {
    setLoading(true);
    setFetchError(null);
    try {
      const params = new URLSearchParams();
      if (nextCity.trim()) params.set("city", nextCity.trim());
      if (nextPlace.trim()) params.set("place", nextPlace.trim());
      if (nextOnline || nextCity.trim().toLowerCase() === "online") {
        params.set("online", "true");
      }

      const res = await fetch(`/api/hackathons?${params.toString()}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as HackathonSearchResponse;
      setSearchResult(data);
    } catch {
      setFetchError(
        "Live hackathon feeds are temporarily unavailable. Use the targeted India Google Search link below."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void runSearch("Pune", "", false);
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runSearch(city, place, onlineOnly);
  };

  const handleCityChip = (chip: string) => {
    if (chip === "Online") {
      setCity("Online");
      setOnlineOnly(true);
      setNearbyMode("Online");
      void runSearch("Online", place, true);
    } else {
      setCity(chip);
      setOnlineOnly(false);
      void runSearch(chip, place, false);
    }
  };

  const handleFindNearMe = () => {
    setGeoError(null);
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGeoError("Browser geolocation unavailable. Select an Indian city from the Nearby Hackathons selector.");
      return;
    }

    setGeoLoading(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const { latitude, longitude } = pos.coords;
          const res = await fetch(
            `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${encodeURIComponent(latitude)}&longitude=${encodeURIComponent(longitude)}&localityLanguage=en`
          );
          if (!res.ok) throw new Error("Reverse geocode failed");
          const data = (await res.json()) as {
            city?: string;
            locality?: string;
            principalSubdivision?: string;
          };
          const detectedCity =
            data.city?.trim() ||
            data.locality?.trim() ||
            data.principalSubdivision?.trim() ||
            "";
          if (!detectedCity) {
            setGeoError("Could not resolve your city automatically. Choose a city from the Nearby Hackathons dropdown.");
          } else {
            setCity(detectedCity);
            setOnlineOnly(false);
            void runSearch(detectedCity, place, false);
          }
        } catch {
          setGeoError("Location detected, but city lookup failed. Select your city manually.");
        } finally {
          setGeoLoading(false);
        }
      },
      (err) => {
        setGeoLoading(false);
        setGeoError(
          err.code === err.PERMISSION_DENIED
            ? "Location permission declined — select any Indian city in Nearby Hackathons instead."
            : "Unable to detect location. Pick a city manually."
        );
      },
      { timeout: 8000 }
    );
  };

  const toggleFilter = (key: HackathonFilterKey) => {
    setActiveFilters((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const handleReset = () => {
    setCity("Pune");
    setPlace("");
    setOnlineOnly(false);
    setNearbyMode("ALL");
    setTechCategory("All Categories");
    setRegStatusFilter("ALL");
    setActiveFilters([]);
    setSortBy("deadline");
    setGeoError(null);
    void runSearch("Pune", "", false);
  };

  const handleCheckWithRuleTrap = async (
    event: HackathonEvent,
    preloadedExtra?: string | null
  ) => {
    if (preloadedExtra !== undefined) {
      setSelectedDetailsEvent(null);
      onSendToRuleTrap(event, preloadedExtra);
      return;
    }

    setCheckingRuleTrapId(event.id);
    let extra: string | null = null;
    if (event.sourcePlatform === "Unstop" && event.sourceRecordId) {
      try {
        const res = await fetch(
          `/api/hackathons/detail?source=Unstop&id=${encodeURIComponent(event.sourceRecordId)}`
        );
        if (res.ok) {
          const d = (await res.json()) as { detailsText?: string | null };
          extra = d.detailsText ?? null;
        }
      } catch {
        extra = null;
      }
    }
    setCheckingRuleTrapId(null);
    setSelectedDetailsEvent(null);
    onSendToRuleTrap(event, extra);
  };

  const filteredEvents = useMemo(() => {
    const live = searchResult?.events ?? [];
    const seen = new Set(live.map((e) => e.id));
    const raw = demoMode
      ? [...DEMO_HACKATHONS.filter((d) => !seen.has(d.id)), ...live]
      : live;
    const byFilters = filterHackathons(raw, activeFilters);
    const byMode =
      nearbyMode === "ALL"
        ? byFilters
        : byFilters.filter((ev) => ev.mode === nearbyMode);
    const byRegStatus =
      regStatusFilter === "ALL"
        ? byMode
        : byMode.filter((ev) => ev.registrationStatus === regStatusFilter);
    const byTech =
      techCategory === "All Categories"
        ? byRegStatus
        : byRegStatus.filter((ev) => {
            const hay = `${ev.name} ${ev.description} ${ev.themes.join(" ")}`.toLowerCase();
            if (techCategory === "AI / ML") return /ai|ml|machine learning|llm|genai|agent/.test(hay);
            if (techCategory === "Web / App") return /web|app|react|next|mobile|android/.test(hay);
            if (techCategory === "Cybersecurity") return /cyber|security|ctf|hack/.test(hay);
            if (techCategory === "Cloud") return /cloud|aws|gcp|azure|devops/.test(hay);
            if (techCategory === "Blockchain") return /blockchain|web3|crypto|solidity/.test(hay);
            if (techCategory === "Hardware / IoT") return /hardware|iot|robotics|embedded/.test(hay);
            return true;
          });
    return sortHackathons(byTech, sortBy);
  }, [searchResult, demoMode, activeFilters, nearbyMode, sortBy, techCategory, regStatusFilter]);

  const fallbackGoogleUrl = buildGoogleHackathonSearchUrl(
    city,
    [place, techCategory !== "All Categories" ? techCategory : ""].filter(Boolean).join(" "),
    onlineOnly,
    nearbyMode
  );

  return (
    <div className="space-y-5">
      {/* Main Search + Pan-India Nearby Hackathons Panel */}
      <section className="rounded-xl border border-[#C5CDE6] dark:border-[#292E47] bg-[#FFFFFF] dark:bg-[#1A1E32] p-4 sm:p-5 space-y-4 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <Compass className="h-4 w-4 text-[#3B5BDB] dark:text-[#7AA2F7]" />
              <h2 className="text-base sm:text-lg font-bold text-[#1E243B] dark:text-[#C0CAF5]">
                Hack Search — Pan-India &amp; Global Discovery
              </h2>
            </div>
            <p className="text-xs text-[#586182] dark:text-[#7882A6] mt-0.5">
              Find nearby Indian city hackathons or online buildathons, inspect rules, and verify eligibility with RuleTrap.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {searchResult && (
              <span className="rounded border border-[#73DACA]/40 bg-[#5EEAD4]/25 dark:bg-[#73DACA]/12 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#0D9488] dark:text-[#73DACA]">
                {searchResult.sourcesUsed.length > 0
                  ? `Live: ${searchResult.sourcesUsed.join(" + ")}`
                  : "Live Feeds Offline"}
              </span>
            )}
            <ResetButton onReset={handleReset} />
          </div>
        </div>

        {/* Pan-India Nearby Hackathons Sub-Bar */}
        <div className="rounded-xl border border-[#C5CDE6] dark:border-[#292E47] bg-[#E6EAF5] dark:bg-[#131624] p-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-md bg-[#3B5BDB]/12 dark:bg-[#7AA2F7]/15 px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-[#3B5BDB] dark:text-[#7AA2F7]">
              <Navigation className="h-3 w-3" />
              Nearby Hackathons
            </span>

            <button
              type="button"
              disabled={geoLoading}
              onClick={handleFindNearMe}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#3B5BDB]/40 dark:border-[#7AA2F7]/40 bg-[#FFFFFF] dark:bg-[#1A1E32] px-3 py-1.5 text-xs font-semibold text-[#3B5BDB] dark:text-[#7AA2F7] hover:opacity-90 cursor-pointer"
            >
              {geoLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Navigation className="h-3.5 w-3.5" />
              )}
              <span>Find Near Me</span>
            </button>

            <select
              aria-label="Indian City or State selector"
              value={INDIAN_CITY_OPTIONS.includes(city as typeof INDIAN_CITY_OPTIONS[number]) ? city : ""}
              onChange={(e) => {
                if (e.target.value) handleCityChip(e.target.value);
              }}
              className="rounded-lg border border-[#C5CDE6] dark:border-[#292E47] bg-[#FFFFFF] dark:bg-[#1A1E32] px-2.5 py-1.5 font-mono text-xs text-[#1E243B] dark:text-[#C0CAF5]"
            >
              <option value="">Select Indian City / Hub...</option>
              {INDIAN_CITY_OPTIONS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-1 rounded-lg border border-[#C5CDE6] dark:border-[#292E47] bg-[#FFFFFF] dark:bg-[#1A1E32] p-0.5">
              {(["ALL", "Offline", "Hybrid", "Online"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    setNearbyMode(m);
                    if (m === "Online") {
                      setOnlineOnly(true);
                    } else if (m === "Offline" || m === "Hybrid") {
                      setOnlineOnly(false);
                    }
                  }}
                  className={`rounded px-2 py-1 font-mono text-[10px] font-semibold cursor-pointer ${
                    nearbyMode === m
                      ? "bg-[#3B5BDB] dark:bg-[#7AA2F7] text-white dark:text-[#131624]"
                      : "text-[#586182] dark:text-[#7882A6]"
                  }`}
                >
                  {m === "ALL" ? "All Modes" : m}
                </button>
              ))}
            </div>
          </div>

          <a
            href={fallbackGoogleUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#7048E8]/40 dark:border-[#BB9AF7]/40 bg-[#7048E8]/10 dark:bg-[#BB9AF7]/15 px-3 py-1.5 font-mono text-[11px] font-semibold text-[#7048E8] dark:text-[#BB9AF7] hover:opacity-90 shrink-0"
          >
            <span>Google: &ldquo;Hackathon in {city || "India"}&rdquo;</span>
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>

        {/* Location & Keyword Search Form */}
        <form onSubmit={handleSearchSubmit} className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
            <div className="md:col-span-4 relative">
              <MapPin className="h-4 w-4 text-[#586182] dark:text-[#7882A6] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={city}
                onChange={(e) => {
                  setCity(e.target.value);
                  if (e.target.value.trim().toLowerCase() === "online") {
                    setOnlineOnly(true);
                  }
                }}
                placeholder="City (e.g., Pune, Bengaluru, Hyderabad)"
                aria-label="City name"
                className="w-full rounded-lg border border-[#C5CDE6] dark:border-[#292E47] bg-[#E6EAF5] dark:bg-[#131624] pl-9 pr-3 py-2.5 text-xs sm:text-sm text-[#1E243B] dark:text-[#C0CAF5] placeholder:text-[#586182] focus:outline-none focus:border-[#3B5BDB] dark:focus:border-[#7AA2F7]"
              />
            </div>

            <div className="md:col-span-5 relative">
              <Search className="h-4 w-4 text-[#586182] dark:text-[#7882A6] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={place}
                onChange={(e) => setPlace(e.target.value)}
                placeholder="Place, college, or topic (e.g., PICT, AI, FinTech)"
                aria-label="Place or location keyword"
                className="w-full rounded-lg border border-[#C5CDE6] dark:border-[#292E47] bg-[#E6EAF5] dark:bg-[#131624] pl-9 pr-3 py-2.5 text-xs sm:text-sm text-[#1E243B] dark:text-[#C0CAF5] placeholder:text-[#586182] focus:outline-none focus:border-[#3B5BDB] dark:focus:border-[#7AA2F7]"
              />
            </div>

            <div className="md:col-span-3 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  const next = !onlineOnly;
                  setOnlineOnly(next);
                  void runSearch(city, place, next);
                }}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2.5 text-xs font-semibold transition-colors cursor-pointer shrink-0 ${
                  onlineOnly
                    ? "border-[#7048E8] dark:border-[#BB9AF7] bg-[#7048E8]/12 dark:bg-[#BB9AF7]/15 text-[#7048E8] dark:text-[#BB9AF7]"
                    : "border-[#C5CDE6] dark:border-[#292E47] bg-[#FFFFFF] dark:bg-[#1A1E32] text-[#586182] dark:text-[#7882A6]"
                }`}
              >
                <Globe className="h-3.5 w-3.5" />
                <span>Online</span>
              </button>

              <button
                type="submit"
                disabled={loading}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#3B5BDB] dark:bg-[#7AA2F7] px-4 py-2.5 text-xs sm:text-sm font-bold text-white dark:text-[#131624] hover:opacity-95 transition-all cursor-pointer disabled:opacity-50"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Search className="h-4 w-4" />
                )}
                <span>Search</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[#586182] dark:text-[#7882A6] mr-1">
              Quick Hubs:
            </span>
            {["Pune", "Bengaluru", "Mumbai", "Delhi NCR", "Hyderabad", "Chennai", "Jaipur", "Online"].map((chip) => {
              const isSelected =
                (chip === "Online" && onlineOnly) ||
                (chip !== "Online" &&
                  !onlineOnly &&
                  city.trim().toLowerCase() === chip.toLowerCase());

              return (
                <button
                  key={chip}
                  type="button"
                  onClick={() => handleCityChip(chip)}
                  className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium transition-colors cursor-pointer ${
                    isSelected
                      ? "border-[#3B5BDB] dark:border-[#7AA2F7] bg-[#3B5BDB]/12 dark:bg-[#7AA2F7]/15 text-[#3B5BDB] dark:text-[#7AA2F7]"
                      : "border-[#C5CDE6] dark:border-[#292E47] bg-[#E6EAF5] dark:bg-[#131624] text-[#586182] dark:text-[#7882A6] hover:border-[#7AA2F7]/50"
                  }`}
                >
                  {chip}
                </button>
              );
            })}
          </div>

          {/* 1-Click Presentation Quick Search Chips */}
          <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-[#C5CDE6]/70 dark:border-[#292E47]/80">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[#7048E8] dark:text-[#BB9AF7] mr-1">
              Quick Presets:
            </span>
            <button
              type="button"
              onClick={() => {
                setCity("Pune");
                setPlace("");
                setOnlineOnly(false);
                setNearbyMode("Offline");
                setTechCategory("All Categories");
                setActiveFilters(["offline"]);
                void runSearch("Pune", "", false);
              }}
              className="rounded-full border border-[#7048E8]/35 dark:border-[#BB9AF7]/40 bg-[#7048E8]/10 dark:bg-[#BB9AF7]/12 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#7048E8] dark:text-[#BB9AF7] hover:opacity-90 cursor-pointer"
            >
              Nearby: Pune Offline
            </button>
            <button
              type="button"
              onClick={() => {
                setCity("Online");
                setPlace("AI");
                setOnlineOnly(true);
                setNearbyMode("Online");
                setTechCategory("AI / ML");
                setActiveFilters(["online"]);
                void runSearch("Online", "AI", true);
              }}
              className="rounded-full border border-[#7048E8]/35 dark:border-[#BB9AF7]/40 bg-[#7048E8]/10 dark:bg-[#BB9AF7]/12 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#7048E8] dark:text-[#BB9AF7] hover:opacity-90 cursor-pointer"
            >
              All India: Online AI
            </button>
            <button
              type="button"
              onClick={() => {
                setCity("India");
                setPlace("");
                setOnlineOnly(false);
                setNearbyMode("ALL");
                setTechCategory("All Categories");
                setActiveFilters(["free", "student"]);
                void runSearch("India", "", false);
              }}
              className="rounded-full border border-[#7048E8]/35 dark:border-[#BB9AF7]/40 bg-[#7048E8]/10 dark:bg-[#BB9AF7]/12 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#7048E8] dark:text-[#BB9AF7] hover:opacity-90 cursor-pointer"
            >
              Free Student Hackathons
            </button>
            {!demoMode && onEnableDemoMode && (
              <button
                type="button"
                onClick={onEnableDemoMode}
                className="ml-auto rounded-full border border-[#0D9488]/40 dark:border-[#73DACA]/40 bg-[#5EEAD4]/20 dark:bg-[#73DACA]/12 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#0D9488] dark:text-[#73DACA] hover:opacity-90 cursor-pointer"
              >
                + Show 3 Demo Cards
              </button>
            )}
          </div>
        </form>

        {geoError && (
          <div className="rounded-lg border border-[#E0AF68]/40 bg-[#E0AF68]/10 px-3 py-2 text-xs text-[#B45309] dark:text-[#E0AF68]">
            {geoError}
          </div>
        )}
      </section>

      {/* Filters & Sorting */}
      <section className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 rounded-xl border border-[#C5CDE6] dark:border-[#292E47] bg-[#FFFFFF] dark:bg-[#1A1E32] px-4 py-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-[#586182] dark:text-[#7882A6] mr-1">
            <Filter className="h-3 w-3" />
            Filters:
          </span>
          {FILTER_OPTIONS.map((opt) => {
            const active = activeFilters.includes(opt.key);
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => toggleFilter(opt.key)}
                className={`rounded-md border px-2.5 py-1 font-mono text-[11px] font-medium transition-colors cursor-pointer ${
                  active
                    ? "border-[#7048E8] dark:border-[#BB9AF7] bg-[#7048E8]/12 dark:bg-[#BB9AF7]/15 text-[#7048E8] dark:text-[#BB9AF7]"
                    : "border-[#C5CDE6] dark:border-[#292E47] bg-[#E6EAF5] dark:bg-[#131624] text-[#586182] dark:text-[#7882A6]"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <select
            aria-label="Registration status"
            value={regStatusFilter}
            onChange={(e) => setRegStatusFilter(e.target.value)}
            className="rounded-lg border border-[#C5CDE6] dark:border-[#292E47] bg-[#E6EAF5] dark:bg-[#131624] px-2.5 py-1.5 font-mono text-xs text-[#1E243B] dark:text-[#C0CAF5]"
          >
            <option value="ALL">All Statuses</option>
            <option value="Open for Registration">Registration Open</option>
            <option value="Upcoming">Upcoming</option>
            <option value="Closed">Closed</option>
          </select>

          <select
            aria-label="Technical category"
            value={techCategory}
            onChange={(e) => setTechCategory(e.target.value)}
            className="rounded-lg border border-[#C5CDE6] dark:border-[#292E47] bg-[#E6EAF5] dark:bg-[#131624] px-2.5 py-1.5 font-mono text-xs text-[#1E243B] dark:text-[#C0CAF5]"
          >
            {TECH_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            id="hack-sort-select"
            aria-label="Sort hackathons"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as HackathonSortBy)}
            className="rounded-lg border border-[#C5CDE6] dark:border-[#292E47] bg-[#E6EAF5] dark:bg-[#131624] px-2.5 py-1.5 font-mono text-xs text-[#1E243B] dark:text-[#C0CAF5]"
          >
            <option value="deadline">Nearest deadline</option>
            <option value="startDate">Upcoming event date</option>
            <option value="location">Location</option>
          </select>
        </div>
      </section>

      {/* Featured Open Hackathons */}
      {!loading && searchResult && searchResult.featured.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#E0AF68]" />
            <h3 className="text-sm font-bold uppercase tracking-wider text-[#1E243B] dark:text-[#C0CAF5]">
              Featured Open Hackathons
            </h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {searchResult.featured.map((event) => (
              <HackathonCard
                key={`feat-${event.id}`}
                event={event}
                isSaved={savedIds.has(event.id)}
                onToggleSave={onToggleSave}
                onViewDetails={(ev) => {
                  setSelectedDetailsEvent(ev);
                  onRecordRecentlyViewed?.(ev);
                }}
                onCheckWithRuleTrap={(ev) => void handleCheckWithRuleTrap(ev)}
                onAddDeadline={onAddDeadline}
                checkingRuleTrapId={checkingRuleTrapId}
              />
            ))}
          </div>
        </section>
      )}

      {/* Search Results Section */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold uppercase tracking-wider text-[#1E243B] dark:text-[#C0CAF5]">
            Search Results ({filteredEvents.length})
          </h3>
          {searchResult?.message && (
            <span className="text-xs text-[#B45309] dark:text-[#E0AF68]">
              {searchResult.message}
            </span>
          )}
        </div>

        {loading && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="h-72 rounded-xl border border-[#C5CDE6] dark:border-[#292E47] bg-[#FFFFFF] dark:bg-[#1A1E32] p-4 animate-pulse space-y-3"
              >
                <div className="h-4 w-28 rounded bg-[#C5CDE6] dark:bg-[#292E47]" />
                <div className="h-5 w-3/4 rounded bg-[#C5CDE6] dark:bg-[#292E47]" />
                <div className="h-12 w-full rounded bg-[#C5CDE6] dark:bg-[#292E47]" />
              </div>
            ))}
          </div>
        )}

        {!loading && fetchError && (
          <div className="rounded-xl border border-[#F7768E]/40 bg-[#F7768E]/10 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 text-xs sm:text-sm text-[#E11D48] dark:text-[#F7768E]">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{fetchError}</span>
            </div>
            <a
              href={fallbackGoogleUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#3B5BDB] dark:bg-[#7AA2F7] px-3.5 py-2 text-xs font-bold text-white dark:text-[#131624] shrink-0"
            >
              <span>Search Google India</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        )}

        {!loading && !fetchError && filteredEvents.length === 0 && (
          <div className="rounded-xl border border-dashed border-[#C5CDE6] dark:border-[#292E47] bg-[#FFFFFF]/70 dark:bg-[#1A1E32]/70 p-8 text-center space-y-3">
            <EmptyStateIllustration variant="search" />
            <div className="text-sm font-semibold text-[#1E243B] dark:text-[#C0CAF5]">
              No matching live hackathons found for the current filters
            </div>
            <p className="text-xs text-[#586182] dark:text-[#7882A6] max-w-md mx-auto">
              Click Reset to clear filters, or run a targeted Google Search for &ldquo;Hackathon in {city || "India"}&rdquo;.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              {!demoMode && onEnableDemoMode && (
                <button
                  type="button"
                  onClick={onEnableDemoMode}
                  className="rounded-lg border border-[#7048E8]/40 dark:border-[#BB9AF7]/45 bg-[#7048E8]/10 dark:bg-[#BB9AF7]/15 px-3.5 py-2 text-xs font-semibold text-[#7048E8] dark:text-[#BB9AF7] cursor-pointer"
                >
                  Show 3 Demo Hackathons
                </button>
              )}
              <button
                type="button"
                onClick={handleReset}
                className="rounded-lg border border-[#C5CDE6] dark:border-[#292E47] px-3.5 py-2 text-xs font-medium text-[#1E243B] dark:text-[#C0CAF5] cursor-pointer"
              >
                Reset Search
              </button>
              <a
                href={fallbackGoogleUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#3B5BDB] dark:bg-[#7AA2F7] px-3.5 py-2 text-xs font-bold text-white dark:text-[#131624]"
              >
                <span>Open Google Search</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        )}

        {!loading && !fetchError && filteredEvents.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredEvents.map((event) => (
              <HackathonCard
                key={event.id}
                event={event}
                isSaved={savedIds.has(event.id)}
                onToggleSave={onToggleSave}
                onViewDetails={(ev) => {
                  setSelectedDetailsEvent(ev);
                  onRecordRecentlyViewed?.(ev);
                }}
                onCheckWithRuleTrap={(ev) => void handleCheckWithRuleTrap(ev)}
                onAddDeadline={onAddDeadline}
                checkingRuleTrapId={checkingRuleTrapId}
              />
            ))}
          </div>
        )}
      </section>

      <HackathonDetailsModal
        event={selectedDetailsEvent}
        onClose={() => setSelectedDetailsEvent(null)}
        onCheckWithRuleTrap={(ev, extra) => void handleCheckWithRuleTrap(ev, extra)}
        existingNote={
          selectedDetailsEvent
            ? interestNotes.find((n) => n.eventId === selectedDetailsEvent.id)
            : undefined
        }
        onSaveInterestNote={onSaveInterestNote}
      />
    </div>
  );
}
