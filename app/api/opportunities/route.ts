import { NextRequest, NextResponse } from "next/server";
import type {
  HackathonMode,
  HackathonRegStatus,
  OpportunitiesResponse,
  OpportunityCategory,
  OpportunityItem,
} from "@/lib/types";

interface UnstopOppRaw {
  id: number;
  title?: string | null;
  seo_url?: string | null;
  public_url?: string | null;
  region?: string | null;
  start_date?: string | null;
  city?: string | null;
  state?: string | null;
  isPaid?: boolean | null;
  prizes?: Array<{ cash?: number | null; currencyCode?: string | null }> | null;
  filters?: Array<{ name?: string | null }> | null;
  jobDetail?: {
    salary?: string | null;
    stipend?: string | null;
    locations?: string[] | null;
  } | null;
  regnRequirements?: {
    end_regn_dt?: string | null;
    reg_status?: string | null;
    remain_days?: string | null;
  } | null;
  organisation?: { name?: string | null } | null;
}

interface CodeforcesContest {
  id: number;
  name: string;
  type: string;
  phase: string;
  durationSeconds: number;
  startTimeSeconds?: number;
}

interface GoogleCseItem {
  title?: string;
  link?: string;
  snippet?: string;
  displayLink?: string;
}

function formatDateReadable(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return null;
  return new Date(ms).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function mapMode(region: string | null | undefined): HackathonMode {
  const r = (region ?? "").toLowerCase();
  if (r === "online") return "Online";
  if (r === "offline") return "Offline";
  if (r === "hybrid") return "Hybrid";
  return "Unspecified";
}

function mapRegStatus(status: string | null | undefined): HackathonRegStatus {
  const s = (status ?? "").toUpperCase();
  if (s === "STARTED" || s === "OPEN") return "Open for Registration";
  if (s === "UPCOMING" || s === "NOT_STARTED") return "Upcoming";
  if (s === "FINISHED" || s === "CLOSED" || s === "ENDED") return "Closed";
  return "Unverified";
}

function formatCashReward(
  prizes: UnstopOppRaw["prizes"],
  jobDetail: UnstopOppRaw["jobDetail"]
): string | null {
  if (jobDetail?.stipend) return jobDetail.stipend;
  if (jobDetail?.salary) return jobDetail.salary;
  if (!Array.isArray(prizes) || prizes.length === 0) return null;
  let total = 0;
  let currency = "INR";
  for (const p of prizes) {
    if (typeof p.cash === "number" && p.cash > 0) {
      total += p.cash;
      if (p.currencyCode) currency = p.currencyCode;
    }
  }
  if (total <= 0) return null;
  return currency.toUpperCase() === "USD"
    ? `$${total.toLocaleString("en-US")}`
    : `₹${total.toLocaleString("en-IN")}`;
}

function getUnstopEndpointConfig(category: OpportunityCategory, query: string): {
  opportunityType: string;
  searchTerm: string;
} {
  switch (category) {
    case "Internships":
      return { opportunityType: "internships", searchTerm: query };
    case "Scholarships":
      return { opportunityType: "scholarships", searchTerm: query };
    case "Workshops":
      return { opportunityType: "workshops", searchTerm: query };
    case "Fellowships":
      return {
        opportunityType: "competitions",
        searchTerm: [query, "fellowship"].filter(Boolean).join(" "),
      };
    case "Research Opportunities":
      return {
        opportunityType: "competitions",
        searchTerm: [query, "research"].filter(Boolean).join(" "),
      };
    case "Coding Competitions":
      return {
        opportunityType: "competitions",
        searchTerm: [query, "coding"].filter(Boolean).join(" "),
      };
    case "Student Development Programs":
      return {
        opportunityType: "workshops",
        searchTerm: [query, "program"].filter(Boolean).join(" "),
      };
  }
}

async function fetchUnstopOpportunities(
  category: OpportunityCategory,
  query: string
): Promise<OpportunityItem[]> {
  const cfg = getUnstopEndpointConfig(category, query);
  const params = new URLSearchParams({
    opportunity: cfg.opportunityType,
    oppstatus: "open",
    per_page: "12",
  });
  if (cfg.searchTerm.trim()) {
    params.set("searchTerm", cfg.searchTerm.trim());
  }

  const res = await fetch(
    `https://unstop.com/api/public/opportunity/search-result?${params.toString()}`,
    {
      headers: { Accept: "application/json" },
      next: { revalidate: 300 },
    }
  );
  if (!res.ok) throw new Error(`Unstop HTTP ${res.status}`);

  const json = (await res.json()) as { data?: { data?: UnstopOppRaw[] } };
  const rows = json.data?.data ?? [];
  const nowIso = new Date().toISOString();

  return rows
    .filter((r) => Boolean(r.title && (r.seo_url || r.public_url)))
    .map((r): OpportunityItem => {
      const mode = mapMode(r.region);
      const regStatus = mapRegStatus(r.regnRequirements?.reg_status);
      const deadlineIso = r.regnRequirements?.end_regn_dt ?? null;
      const deadlineReadable = formatDateReadable(deadlineIso);
      const orgName = r.organisation?.name?.trim() || "Verified Unstop Organizer";
      const url =
        r.seo_url ||
        (r.public_url ? `https://unstop.com/${r.public_url}` : "https://unstop.com/");
      const eligible = (r.filters ?? [])
        .map((f) => f.name?.trim())
        .filter((v): v is string => Boolean(v));
      const loc = r.city?.trim()
        ? [r.city.trim(), r.state?.trim()].filter(Boolean).join(", ")
        : r.jobDetail?.locations?.join(", ") || (mode === "Online" ? "Remote / Online" : "See official listing");

      return {
        id: `opp-unstop-${category}-${r.id}`,
        category,
        name: r.title!.trim(),
        organizer: orgName,
        description: `Official ${category.slice(0, -1)} listing hosted on Unstop by ${orgName}.${r.regnRequirements?.remain_days ? ` (${r.regnRequirements.remain_days})` : ""}`,
        eligibility: eligible.length > 0 ? eligible : ["See official Unstop listing"],
        mode,
        location: loc,
        importantDates: deadlineReadable ? `Deadline: ${deadlineReadable}` : null,
        deadlineIso,
        rewardOrStipend: formatCashReward(r.prizes, r.jobDetail),
        registrationStatus: regStatus,
        officialSource: "Unstop Public API",
        officialSourceUrl: url,
        applicationUrl: url,
        verificationTier: "VERIFIED_PUBLIC_FEED",
        lastVerifiedAt: nowIso,
        tags: eligible.slice(0, 3),
      };
    });
}

async function fetchCodeforcesContests(query: string): Promise<OpportunityItem[]> {
  const res = await fetch("https://codeforces.com/api/contest.list?gym=false", {
    headers: { Accept: "application/json" },
    next: { revalidate: 300 },
  });
  if (!res.ok) throw new Error(`Codeforces HTTP ${res.status}`);
  const json = (await res.json()) as {
    status: string;
    result?: CodeforcesContest[];
  };
  if (json.status !== "OK" || !Array.isArray(json.result)) return [];

  const qLower = query.trim().toLowerCase();
  const nowIso = new Date().toISOString();

  return json.result
    .filter((c) => c.phase === "BEFORE" || c.phase === "CODING")
    .filter((c) => !qLower || c.name.toLowerCase().includes(qLower))
    .slice(0, 8)
    .map((c): OpportunityItem => {
      const startIso = c.startTimeSeconds
        ? new Date(c.startTimeSeconds * 1000).toISOString()
        : null;
      const startLabel = startIso
        ? new Date(startIso).toLocaleString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          })
        : null;
      const durationHours = Math.round((c.durationSeconds / 3600) * 10) / 10;
      const contestUrl = `https://codeforces.com/contests/${c.id}`;

      return {
        id: `opp-cf-${c.id}`,
        category: "Coding Competitions",
        name: c.name,
        organizer: "Codeforces",
        description: `Rated competitive programming contest (${c.type}) — Duration: ${durationHours}h.`,
        eligibility: ["Open to all students & programmers"],
        mode: "Online",
        location: "Online (Codeforces)",
        importantDates: startLabel ? `Starts: ${startLabel}` : null,
        deadlineIso: startIso,
        rewardOrStipend: null,
        registrationStatus: c.phase === "CODING" ? "Open for Registration" : "Upcoming",
        officialSource: "Codeforces Public API",
        officialSourceUrl: contestUrl,
        applicationUrl: contestUrl,
        verificationTier: "VERIFIED_PUBLIC_FEED",
        lastVerifiedAt: nowIso,
        tags: [c.type, `${durationHours}h`],
      };
    });
}

async function fetchGoogleCseOpportunities(
  category: OpportunityCategory,
  query: string,
  location: string
): Promise<OpportunityItem[]> {
  const apiKey = process.env.GOOGLE_SEARCH_API_KEY?.trim();
  const cx = process.env.GOOGLE_SEARCH_CX?.trim();
  if (!apiKey || !cx) return [];

  const q = [query.trim(), location.trim(), category, "official apply"]
    .filter(Boolean)
    .join(" ");
  const url = `https://www.googleapis.com/customsearch/v1?key=${encodeURIComponent(apiKey)}&cx=${encodeURIComponent(cx)}&q=${encodeURIComponent(q)}&num=5`;
  const res = await fetch(url, { next: { revalidate: 300 } });
  if (!res.ok) return [];
  const data = (await res.json()) as { items?: GoogleCseItem[] };
  const nowIso = new Date().toISOString();

  return (data.items ?? [])
    .filter((it) => Boolean(it.title && it.link))
    .map((it, idx): OpportunityItem => ({
      id: `opp-gcse-${category}-${idx}`,
      category,
      name: it.title!,
      organizer: it.displayLink || "External Web Source",
      description:
        it.snippet ||
        "Search result — open the official source URL to confirm eligibility and deadlines.",
      eligibility: ["Verify eligibility on official portal"],
      mode: "Unspecified",
      location: location.trim() || "See official page",
      importantDates: null,
      deadlineIso: null,
      rewardOrStipend: null,
      registrationStatus: "Unverified",
      officialSource: "Google Custom Search",
      officialSourceUrl: it.link!,
      applicationUrl: it.link!,
      verificationTier: "SEARCH_SNIPPET",
      lastVerifiedAt: nowIso,
      tags: ["Search Result"],
    }));
}

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const rawCategory = searchParams.get("category") ?? "Internships";
  const query = (searchParams.get("q") ?? "").trim();
  const location = (searchParams.get("location") ?? "").trim();

  const validCategories: OpportunityCategory[] = [
    "Internships",
    "Scholarships",
    "Workshops",
    "Fellowships",
    "Research Opportunities",
    "Coding Competitions",
    "Student Development Programs",
  ];
  const category: OpportunityCategory = validCategories.includes(
    rawCategory as OpportunityCategory
  )
    ? (rawCategory as OpportunityCategory)
    : "Internships";

  const combinedQuery = [query, location].filter(Boolean).join(" ").trim();
  const googleSearchConfigured = Boolean(
    process.env.GOOGLE_SEARCH_API_KEY?.trim() && process.env.GOOGLE_SEARCH_CX?.trim()
  );
  const googleFallbackUrl = `https://www.google.com/search?q=${encodeURIComponent(
    [query, location, category, "student application official"].filter(Boolean).join(" ")
  )}`;

  const tasks: Array<Promise<OpportunityItem[]>> = [
    fetchUnstopOpportunities(category, combinedQuery),
  ];

  if (category === "Coding Competitions") {
    tasks.push(fetchCodeforcesContests(query));
  }
  if (googleSearchConfigured) {
    tasks.push(fetchGoogleCseOpportunities(category, query, location));
  }

  const settled = await Promise.allSettled(tasks);
  const items: OpportunityItem[] = [];
  const sourcesUsed: string[] = [];

  if (settled[0]?.status === "fulfilled") {
    items.push(...settled[0].value);
    sourcesUsed.push("Unstop Public API");
  }
  if (category === "Coding Competitions" && settled[1]?.status === "fulfilled") {
    items.push(...settled[1].value);
    sourcesUsed.push("Codeforces Public API");
  }
  const gcseIndex = category === "Coding Competitions" ? 2 : 1;
  if (
    googleSearchConfigured &&
    settled[gcseIndex]?.status === "fulfilled" &&
    settled[gcseIndex].value.length > 0
  ) {
    items.push(...settled[gcseIndex].value);
    sourcesUsed.push("Google Custom Search");
  }

  const liveAvailable = sourcesUsed.length > 0;
  const payload: OpportunitiesResponse = {
    items,
    sourcesUsed,
    googleSearchConfigured,
    googleFallbackUrl,
    liveAvailable,
    message: !liveAvailable
      ? "Live opportunity feeds could not be reached. Use the Google Search fallback link below."
      : undefined,
  };

  return NextResponse.json(payload);
}
