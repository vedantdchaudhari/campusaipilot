import type {
  HackathonEvent,
  HackathonFilterKey,
  HackathonSortBy,
} from "./types";

export function stripHtml(input: string): string {
  return input
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&rsquo;/gi, "'")
    .replace(/&lsquo;/gi, "'")
    .replace(/&ldquo;/gi, '"')
    .replace(/&rdquo;/gi, '"')
    .replace(/&mdash;/gi, "—")
    .replace(/\s+/g, " ")
    .trim();
}

export function buildGoogleHackathonSearchUrl(
  city: string,
  placeOrQuery: string,
  onlineOnly: boolean,
  modeLabel?: string
): string {
  const cleanCity = city.trim();
  const cleanQuery = placeOrQuery.trim();
  const modeToken = modeLabel && modeLabel !== "ALL" ? modeLabel.toLowerCase() : "";

  if (onlineOnly || cleanCity.toLowerCase() === "online") {
    const q = ["online hackathon India 2026 2027 college register", cleanQuery, modeToken]
      .filter(Boolean)
      .join(" ");
    return `https://www.google.com/search?q=${encodeURIComponent(q)}`;
  }

  const cityPart = cleanCity ? `Hackathon in ${cleanCity} India 2026 2027 college register` : "Hackathon in India 2026 2027 college register";
  const q = [cityPart, cleanQuery, modeToken].filter(Boolean).join(" ");
  return `https://www.google.com/search?q=${encodeURIComponent(q)}`;
}

export function filterHackathons(
  events: HackathonEvent[],
  activeFilters: HackathonFilterKey[]
): HackathonEvent[] {
  if (activeFilters.length === 0) return events;

  return events.filter((ev) => {
    for (const f of activeFilters) {
      if (f === "open" && ev.registrationStatus !== "Open for Registration") {
        return false;
      }
      if (f === "upcoming" && ev.registrationStatus !== "Upcoming") {
        return false;
      }
      if (f === "online" && ev.mode !== "Online" && ev.mode !== "Hybrid") {
        return false;
      }
      if (f === "offline" && ev.mode !== "Offline" && ev.mode !== "Hybrid") {
        return false;
      }
      if (f === "free" && ev.isFree !== true) {
        return false;
      }
      if (f === "student" && !ev.studentEligible) {
        return false;
      }
      if (f === "individual" && ev.minTeamSize !== 1 && ev.maxTeamSize !== 1) {
        return false;
      }
      if (f === "team" && (ev.maxTeamSize === null || ev.maxTeamSize <= 1)) {
        return false;
      }
      if (f === "closingSoon" && !ev.closingSoon) {
        return false;
      }
    }
    return true;
  });
}

function parseSortableTime(iso: string | null): number {
  if (!iso) return Number.POSITIVE_INFINITY;
  const ms = Date.parse(iso);
  return Number.isNaN(ms) ? Number.POSITIVE_INFINITY : ms;
}

export function sortHackathons(
  events: HackathonEvent[],
  sortBy: HackathonSortBy
): HackathonEvent[] {
  const copy = [...events];
  copy.sort((a, b) => {
    if (sortBy === "deadline") {
      const diff =
        parseSortableTime(a.registrationDeadlineIso) -
        parseSortableTime(b.registrationDeadlineIso);
      if (diff !== 0) return diff;
      return a.name.localeCompare(b.name);
    }
    if (sortBy === "startDate") {
      const diff =
        parseSortableTime(a.startDateIso) - parseSortableTime(b.startDateIso);
      if (diff !== 0) return diff;
      return (
        parseSortableTime(a.registrationDeadlineIso) -
        parseSortableTime(b.registrationDeadlineIso)
      );
    }
    // sortBy === "location"
    const locA = `${a.city} ${a.venue ?? ""}`.toLowerCase();
    const locB = `${b.city} ${b.venue ?? ""}`.toLowerCase();
    return locA.localeCompare(locB);
  });
  return copy;
}

export function buildRuleTrapTextFromHackathon(
  event: HackathonEvent,
  extraOfficialDetails?: string | null
): string {
  const lines: string[] = [
    `${event.name.toUpperCase()} — OFFICIAL EVENT CONSTRAINTS (${event.sourcePlatform.toUpperCase()})`,
  ];

  lines.push(`1. Organizer: ${event.organizer}`);
  lines.push(
    `2. Participation Mode & Location: ${event.mode}${event.city ? ` (${event.city})` : ""}${event.venue ? ` — Venue: ${event.venue}` : ""}`
  );

  if (event.maxTeamSize) {
    lines.push(
      `3. Team Size Cap: Maximum ${event.maxTeamSize} members per team${event.minTeamSize ? ` (minimum ${event.minTeamSize})` : ""}.`
    );
  }

  if (event.registrationDeadline) {
    lines.push(
      `4. Registration Deadline: Must submit registration before ${event.registrationDeadline}.`
    );
  }

  if (event.eligibility.length > 0) {
    lines.push(
      `5. Eligibility Requirements: Must meet ${event.eligibility.join(", ")} criteria.`
    );
  } else if (event.studentEligible) {
    lines.push("5. Eligibility Requirements: Applicant must be an eligible student.");
  }

  if (event.isFree !== null) {
    lines.push(
      `6. Registration Fee: ${event.isFree ? "Free registration (no fee required)." : "Paid registration fee applies — verify fee receipt before deadline."}`
    );
  }

  if (event.registrationUrl) {
    lines.push(`7. Official Registration Portal: Must register via ${event.registrationUrl}.`);
  }

  if (extraOfficialDetails && extraOfficialDetails.trim()) {
    const cleaned = stripHtml(extraOfficialDetails).slice(0, 1200);
    lines.push("");
    lines.push("Additional Organizer Notice Details:");
    lines.push(cleaned);
  }

  return lines.join("\n");
}
