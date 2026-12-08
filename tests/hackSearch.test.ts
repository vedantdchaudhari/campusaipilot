import test from "node:test";
import assert from "node:assert/strict";
import {
  buildGoogleHackathonSearchUrl,
  buildRuleTrapTextFromHackathon,
  filterHackathons,
  sortHackathons,
  stripHtml,
} from "../lib/hackSearch.ts";
import { runDeterministicAudit } from "../lib/trapScanner.ts";
import type { HackathonEvent } from "../lib/types.ts";

const SAMPLE_EVENTS: HackathonEvent[] = [
  {
    id: "u-1",
    sourcePlatform: "Unstop",
    verificationTier: "VERIFIED_PUBLIC_FEED",
    name: "Pune TechFiesta",
    organizer: "PICT Pune",
    description: "Annual student hackathon",
    city: "Pune",
    venue: "PICT Campus",
    mode: "Offline",
    startDate: "20 Dec 2026",
    startDateIso: "2026-12-20T09:00:00+05:30",
    registrationDeadline: "15 Dec 2026",
    registrationDeadlineIso: "2026-12-15T23:59:00+05:30",
    deadlineLabel: "7 days left",
    closingSoon: true,
    prizePool: "₹3,50,000",
    eligibility: ["Engineering Students"],
    teamSizeLabel: "1–4 members",
    minTeamSize: 1,
    maxTeamSize: 4,
    isFree: true,
    studentEligible: true,
    registrationStatus: "Open for Registration",
    registrationUrl: "https://unstop.com/example",
    officialSourceUrl: "https://unstop.com/example",
    lastVerifiedAt: "2026-12-08T00:00:00Z",
    featured: true,
    themes: ["AI"],
  },
  {
    id: "d-2",
    sourcePlatform: "Devpost",
    verificationTier: "VERIFIED_PUBLIC_FEED",
    name: "Global Cloud Challenge",
    organizer: "CloudOrg",
    description: "Online global buildathon",
    city: "Online",
    venue: null,
    mode: "Online",
    startDate: "10 Jan 2027",
    startDateIso: "2027-01-10T00:00:00Z",
    registrationDeadline: "25 Dec 2026",
    registrationDeadlineIso: "2026-12-25T23:59:00Z",
    deadlineLabel: "17 days left",
    closingSoon: false,
    prizePool: "$50,000",
    eligibility: ["Open"],
    teamSizeLabel: null,
    minTeamSize: null,
    maxTeamSize: null,
    isFree: false,
    studentEligible: false,
    registrationStatus: "Upcoming",
    registrationUrl: "https://devpost.com/example",
    officialSourceUrl: "https://devpost.com/example",
    lastVerifiedAt: "2026-12-08T00:00:00Z",
    featured: false,
    themes: ["Cloud"],
  },
];

test("stripHtml cleans prize and organizer markup cleanly", () => {
  assert.equal(stripHtml("₹ <span>30,000</span> &amp; Goodies"), "₹ 30,000 & Goodies");
});

test("filterHackathons filters by open, online, offline, free, student, and closingSoon", () => {
  assert.equal(filterHackathons(SAMPLE_EVENTS, ["open"]).length, 1);
  assert.equal(filterHackathons(SAMPLE_EVENTS, ["upcoming"]).length, 1);
  assert.equal(filterHackathons(SAMPLE_EVENTS, ["online"]).length, 1);
  assert.equal(filterHackathons(SAMPLE_EVENTS, ["offline", "free", "student", "closingSoon"]).length, 1);
});

test("sortHackathons sorts by deadline, startDate, and location", () => {
  const byDeadline = sortHackathons(SAMPLE_EVENTS, "deadline");
  assert.equal(byDeadline[0].id, "u-1");

  const byLocation = sortHackathons(SAMPLE_EVENTS, "location");
  assert.equal(byLocation[0].city, "Online");
});

test("buildGoogleHackathonSearchUrl builds accurate Pan-India fallback URLs", () => {
  const puneUrl = buildGoogleHackathonSearchUrl("Pune", "AI", false);
  assert.ok(puneUrl.startsWith("https://www.google.com/search?q="));
  assert.ok(
    decodeURIComponent(puneUrl).includes("Hackathon in Pune India 2026 2027 college register")
  );

  const onlineUrl = buildGoogleHackathonSearchUrl("", "", true);
  assert.ok(
    decodeURIComponent(onlineUrl).includes("online hackathon India 2026 2027 college register")
  );
});

test("buildRuleTrapTextFromHackathon integrates directly with runDeterministicAudit", () => {
  const rulesText = buildRuleTrapTextFromHackathon(SAMPLE_EVENTS[0]);
  const audit = runDeterministicAudit(
    rulesText,
    "Our team has 5 members and is ready.",
    SAMPLE_EVENTS[0].name
  );
  assert.equal(audit.verdict, "DISQUALIFICATION TRAP");
  const teamCheck = audit.checks.find((c) => c.category === "Team Size Cap");
  assert.equal(teamCheck?.status, "VIOLATED");
});
