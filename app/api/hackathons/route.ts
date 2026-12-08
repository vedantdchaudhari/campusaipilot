import { NextRequest, NextResponse } from "next/server";
import { buildGoogleHackathonSearchUrl, stripHtml } from "@/lib/hackSearch";
import type {
  HackathonEvent,
  HackathonMode,
  HackathonRegStatus,
  HackathonSearchResponse,
} from "@/lib/types";

interface UnstopPrize {
  cash?: number | null;
  currencyCode?: string | null;
  others?: string | null;
}

interface UnstopFilter {
  name?: string | null;
  type?: string | null;
}

interface UnstopItem {
  id: number;
  title?: string | null;
  seo_url?: string | null;
  public_url?: string | null;
  region?: string | null;
  start_date?: string | null;
  end_date?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  address?: string | null;
  isPaid?: boolean | null;
  prizes?: UnstopPrize[] | null;
  filters?: UnstopFilter[] | null;
  regnRequirements?: {
    start_regn_dt?: string | null;
    end_regn_dt?: string | null;
    min_team_size?: number | null;
    max_team_size?: number | null;
    reg_status?: string | null;
    remain_days?: string | null;
    remaining_time?: number | null;
    eligibility?: string | null;
  } | null;
  organisation?: {
    name?: string | null;
  } | null;
}

interface DevpostItem {
  id: number;
  title?: string | null;
  url?: string | null;
  open_state?: string | null;
  time_left_to_submission?: string | null;
  submission_period_dates?: string | null;
  displayed_location?: {
    icon?: string | null;
    location?: string | null;
  } | null;
  prize_amount?: string | null;
  organization_name?: string | null;
  featured?: boolean | null;
  themes?: Array<{ name?: string | null }> | null;
  invite_only?: boolean | null;
  eligibility_requirement_invite_only_description?: string | null;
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

function formatUnstopPrize(prizes: UnstopPrize[] | null | undefined): string | null {
  if (!Array.isArray(prizes) || prizes.length === 0) return null;
  let totalCash = 0;
  let currency = "INR";
  for (const p of prizes) {
    if (typeof p.cash === "number" && p.cash > 0) {
      totalCash += p.cash;
      if (p.currencyCode) currency = p.currencyCode;
    }
  }
  if (totalCash <= 0) return null;
  if (currency.toUpperCase() === "INR") {
    return `₹${totalCash.toLocaleString("en-IN")}`;
  }
  if (currency.toUpperCase() === "USD") {
    return `$${totalCash.toLocaleString("en-US")}`;
  }
  return `${totalCash.toLocaleString()} ${currency}`;
}

function mapUnstopRegStatus(status: string | null | undefined): HackathonRegStatus {
  const s = (status ?? "").toUpperCase();
  if (s === "STARTED" || s === "OPEN") return "Open for Registration";
  if (s === "UPCOMING" || s === "NOT_STARTED") return "Upcoming";
  if (s === "FINISHED" || s === "CLOSED" || s === "ENDED") return "Closed";
  return "Unverified";
}

function mapUnstopMode(region: string | null | undefined): HackathonMode {
  const r = (region ?? "").toLowerCase();
  if (r === "online") return "Online";
  if (r === "offline") return "Offline";
  if (r === "hybrid") return "Hybrid";
  return "Unspecified";
}

function mapDevpostRegStatus(state: string | null | undefined): HackathonRegStatus {
  const s = (state ?? "").toLowerCase();
  if (s === "open") return "Open for Registration";
  if (s === "upcoming") return "Upcoming";
  if (s === "ended" || s === "closed") return "Closed";
  return "Unverified";
}

function isDevpostClosingSoon(timeLeft: string | null | undefined): boolean {
  if (!timeLeft) return false;
  const lower = timeLeft.toLowerCase();
  if (lower.includes("hour")) return true;
  const daysMatch = lower.match(/(\d+)\s*day/);
  if (daysMatch) {
    return Number(daysMatch[1]) <= 7;
  }
  return false;
}

async function fetchUnstopHackathons(
  searchTerm: string,
  onlineOnly: boolean
): Promise<HackathonEvent[]> {
  const params = new URLSearchParams({
    opportunity: "hackathons",
    per_page: "15",
  });
  if (searchTerm.trim()) {
    params.set("searchTerm", searchTerm.trim());
  }
  if (onlineOnly) {
    params.set("type", "online");
  }

  const res = await fetch(
    `https://unstop.com/api/public/opportunity/search-result?${params.toString()}`,
    {
      headers: { Accept: "application/json" },
      next: { revalidate: 300 },
    }
  );
  if (!res.ok) {
    throw new Error(`Unstop API HTTP ${res.status}`);
  }

  const json = (await res.json()) as {
    data?: { data?: UnstopItem[] };
  };
  const items = json.data?.data ?? [];
  const nowIso = new Date().toISOString();

  return items
    .filter((item) => Boolean(item.title && (item.seo_url || item.public_url)))
    .map((item): HackathonEvent => {
      const reg = item.regnRequirements;
      const mode = mapUnstopMode(item.region);
      const regStatus = mapUnstopRegStatus(reg?.reg_status);
      const deadlineIso = reg?.end_regn_dt ?? null;
      const startIso = item.start_date ?? reg?.start_regn_dt ?? null;
      const remainingSec = reg?.remaining_time ?? null;
      const closingSoon =
        regStatus === "Open for Registration" &&
        typeof remainingSec === "number" &&
        remainingSec > 0 &&
        remainingSec <= 7 * 86400;

      const eligibleNames = (item.filters ?? [])
        .map((f) => f.name?.trim())
        .filter((v): v is string => Boolean(v));

      const minTeam = typeof reg?.min_team_size === "number" ? reg.min_team_size : null;
      const maxTeam = typeof reg?.max_team_size === "number" ? reg.max_team_size : null;
      const teamSizeLabel =
        minTeam && maxTeam
          ? minTeam === maxTeam
            ? `${maxTeam} member${maxTeam > 1 ? "s" : ""}`
            : `${minTeam}–${maxTeam} members`
          : maxTeam
            ? `Up to ${maxTeam} members`
            : null;

      const officialUrl =
        item.seo_url ||
        (item.public_url ? `https://unstop.com/${item.public_url}` : "https://unstop.com/hackathons");

      const cityDisplay = item.city?.trim()
        ? [item.city.trim(), item.state?.trim()].filter(Boolean).join(", ")
        : mode === "Online"
          ? "Online"
          : "City not specified (see organizer page)";

      const studentEligible =
        eligibleNames.length === 0 ||
        eligibleNames.some((n) =>
          /student|undergraduate|postgraduate|engineering|college|school|all/i.test(n)
        ) ||
        (reg?.eligibility ?? "").toLowerCase().includes("students");

      const orgName = item.organisation?.name?.trim() || "Organizer listed on Unstop";

      return {
        id: `unstop-${item.id}`,
        sourcePlatform: "Unstop",
        sourceRecordId: String(item.id),
        verificationTier: "VERIFIED_PUBLIC_FEED",
        name: item.title!.trim(),
        organizer: orgName,
        description: `Verified hackathon listing hosted on Unstop by ${orgName}.${teamSizeLabel ? ` Team size: ${teamSizeLabel}.` : ""}`,
        city: cityDisplay,
        venue: item.address?.trim() || null,
        mode,
        startDate: formatDateReadable(startIso),
        startDateIso: startIso,
        registrationDeadline: formatDateReadable(deadlineIso),
        registrationDeadlineIso: deadlineIso,
        deadlineLabel: reg?.remain_days?.trim() || null,
        closingSoon,
        prizePool: formatUnstopPrize(item.prizes),
        eligibility: eligibleNames.length > 0 ? eligibleNames : ["See official Unstop listing"],
        teamSizeLabel,
        minTeamSize: minTeam,
        maxTeamSize: maxTeam,
        isFree: typeof item.isPaid === "boolean" ? !item.isPaid : null,
        studentEligible,
        registrationStatus: regStatus,
        registrationUrl: officialUrl,
        officialSourceUrl: officialUrl,
        lastVerifiedAt: nowIso,
        featured: regStatus === "Open for Registration",
        themes: eligibleNames.slice(0, 3),
      };
    });
}

async function fetchDevpostHackathons(
  searchTerm: string,
  onlineOnly: boolean
): Promise<HackathonEvent[]> {
  const params = new URLSearchParams({
    page: "1",
  });
  if (searchTerm.trim()) {
    params.set("search", searchTerm.trim());
  }
  if (onlineOnly) {
    params.append("challenge_type[]", "online");
  }

  const res = await fetch(
    `https://devpost.com/api/hackathons?${params.toString()}`,
    {
      headers: { Accept: "application/json" },
      next: { revalidate: 300 },
    }
  );
  if (!res.ok) {
    throw new Error(`Devpost API HTTP ${res.status}`);
  }

  const json = (await res.json()) as { hackathons?: DevpostItem[] };
  const items = json.hackathons ?? [];
  const nowIso = new Date().toISOString();

  return items
    .filter((item) => Boolean(item.title && item.url))
    .map((item): HackathonEvent => {
      const loc = item.displayed_location?.location?.trim() || "Unspecified";
      const isOnline =
        item.displayed_location?.icon === "globe" || loc.toLowerCase() === "online";
      const mode: HackathonMode = isOnline ? "Online" : "Offline";
      const regStatus = mapDevpostRegStatus(item.open_state);
      const rawPrize = item.prize_amount ? stripHtml(item.prize_amount).replace(/\s+/g, "") : "";
      const prizePool = rawPrize && /\d/.test(rawPrize) ? rawPrize : null;
      const themes = (item.themes ?? [])
        .map((t) => t.name?.trim())
        .filter((v): v is string => Boolean(v));

      const eligibility: string[] = [];
      if (item.invite_only && item.eligibility_requirement_invite_only_description) {
        eligibility.push(stripHtml(item.eligibility_requirement_invite_only_description));
      } else {
        eligibility.push("Open / See Devpost rules");
      }

      return {
        id: `devpost-${item.id}`,
        sourcePlatform: "Devpost",
        sourceRecordId: String(item.id),
        verificationTier: "VERIFIED_PUBLIC_FEED",
        name: item.title!.trim(),
        organizer: item.organization_name?.trim() || "Devpost Organizer",
        description: `${themes.length > 0 ? `Themes: ${themes.join(", ")}. ` : ""}Listed on Devpost (${item.submission_period_dates || "Check official timeline"}).`,
        city: isOnline ? "Online" : loc,
        venue: isOnline ? null : loc,
        mode,
        startDate: item.submission_period_dates?.trim() || null,
        startDateIso: null,
        registrationDeadline: item.submission_period_dates?.trim() || null,
        registrationDeadlineIso: null,
        deadlineLabel: item.time_left_to_submission?.trim() || null,
        closingSoon:
          regStatus === "Open for Registration" &&
          isDevpostClosingSoon(item.time_left_to_submission),
        prizePool,
        eligibility,
        teamSizeLabel: null,
        minTeamSize: null,
        maxTeamSize: null,
        isFree: true,
        studentEligible: true,
        registrationStatus: regStatus,
        registrationUrl: item.url!,
        officialSourceUrl: item.url!,
        lastVerifiedAt: nowIso,
        featured: Boolean(item.featured) || regStatus === "Open for Registration",
        themes: themes.slice(0, 3),
      };
    });
}

async function fetchGoogleCustomSearch(
  city: string,
  place: string,
  onlineOnly: boolean
): Promise<HackathonEvent[]> {
  const apiKey = process.env.GOOGLE_SEARCH_API_KEY?.trim();
  const cx = process.env.GOOGLE_SEARCH_CX?.trim();
  if (!apiKey || !cx) return [];

  const qParts = [place.trim(), onlineOnly ? "online" : city.trim(), "hackathon registration"]
    .filter(Boolean)
    .join(" ");

  const url = `https://www.googleapis.com/customsearch/v1?key=${encodeURIComponent(apiKey)}&cx=${encodeURIComponent(cx)}&q=${encodeURIComponent(qParts)}&num=6`;
  const res = await fetch(url, { next: { revalidate: 300 } });
  if (!res.ok) {
    throw new Error(`Google Search API HTTP ${res.status}`);
  }

  const data = (await res.json()) as { items?: GoogleCseItem[] };
  const items = data.items ?? [];
  const nowIso = new Date().toISOString();

  return items
    .filter((it) => Boolean(it.title && it.link))
    .map((it, idx): HackathonEvent => ({
      id: `gcse-${idx}-${Buffer.from(it.link!).toString("base64").slice(0, 10)}`,
      sourcePlatform: "Google Custom Search",
      verificationTier: "SEARCH_SNIPPET",
      name: it.title!,
      organizer: it.displayLink || "External Web Source (Verify on Organizer Page)",
      description: it.snippet || "Web search result — open the official source link to verify dates and eligibility.",
      city: onlineOnly ? "Online" : city.trim() || "See source link",
      venue: null,
      mode: onlineOnly ? "Online" : "Unspecified",
      startDate: null,
      startDateIso: null,
      registrationDeadline: null,
      registrationDeadlineIso: null,
      deadlineLabel: null,
      closingSoon: false,
      prizePool: null,
      eligibility: ["Verify eligibility on official page"],
      teamSizeLabel: null,
      minTeamSize: null,
      maxTeamSize: null,
      isFree: null,
      studentEligible: true,
      registrationStatus: "Unverified",
      registrationUrl: it.link!,
      officialSourceUrl: it.link!,
      lastVerifiedAt: nowIso,
      featured: false,
      themes: ["Web Search Result"],
    }));
}

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const city = (searchParams.get("city") ?? "").trim();
  const place = (searchParams.get("place") ?? "").trim();
  const onlineOnly = searchParams.get("online") === "true";

  const combinedQuery = [city.toLowerCase() === "online" ? "" : city, place]
    .filter(Boolean)
    .join(" ")
    .trim();

  const googleSearchConfigured = Boolean(
    process.env.GOOGLE_SEARCH_API_KEY?.trim() && process.env.GOOGLE_SEARCH_CX?.trim()
  );
  const googleFallbackUrl = buildGoogleHackathonSearchUrl(city, place, onlineOnly);

  const settled = await Promise.allSettled([
    fetchUnstopHackathons(combinedQuery, onlineOnly),
    fetchDevpostHackathons(combinedQuery, onlineOnly),
    googleSearchConfigured
      ? fetchGoogleCustomSearch(city, place, onlineOnly)
      : Promise.resolve([] as HackathonEvent[]),
  ]);

  const sourcesUsed: string[] = [];
  const allEvents: HackathonEvent[] = [];

  if (settled[0].status === "fulfilled") {
    sourcesUsed.push("Unstop Public API");
    allEvents.push(...settled[0].value);
  }
  if (settled[1].status === "fulfilled") {
    sourcesUsed.push("Devpost Public API");
    allEvents.push(...settled[1].value);
  }
  if (settled[2].status === "fulfilled" && settled[2].value.length > 0) {
    sourcesUsed.push("Google Custom Search API");
    allEvents.push(...settled[2].value);
  }

  // Deduplicate by normalized name + URL
  const seen = new Set<string>();
  const deduped: HackathonEvent[] = [];
  for (const ev of allEvents) {
    const key = `${ev.name.toLowerCase()}::${ev.officialSourceUrl.toLowerCase()}`;
    if (!seen.has(key)) {
      seen.add(key);
      deduped.push(ev);
    }
  }

  const featured = deduped
    .filter((e) => e.verificationTier === "VERIFIED_PUBLIC_FEED" && e.registrationStatus === "Open for Registration")
    .slice(0, 3);

  const liveAvailable = sourcesUsed.length > 0;
  const payload: HackathonSearchResponse = {
    events: deduped,
    featured,
    sourcesUsed,
    googleSearchConfigured,
    googleFallbackUrl,
    liveAvailable,
    message: !liveAvailable
      ? "Live public hackathon feeds could not be reached right now. Use the Google Search fallback below to find official events directly."
      : undefined,
  };

  return NextResponse.json(payload);
}
