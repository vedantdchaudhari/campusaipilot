import test from "node:test";
import assert from "node:assert/strict";
import {
  collectValidDeadlinesFromSaved,
  computeDeadlineUrgency,
  sortDeadlinesNearest,
} from "../lib/deadlineUtils.ts";
import { buildAuditReportMarkdown, mapStatusToOutcome } from "../lib/reportExport.ts";
import { runDeterministicAudit } from "../lib/trapScanner.ts";
import type { DeadlineItem, HackathonEvent } from "../lib/types.ts";

test("computeDeadlineUrgency handles overdue, today, soon, upcoming, and completed accurately", () => {
  const ref = new Date("2026-12-08T10:00:00Z");

  assert.equal(computeDeadlineUrgency("2026-12-06", false, ref).tone, "overdue");
  assert.equal(computeDeadlineUrgency("2026-12-08", false, ref).tone, "today");
  assert.equal(computeDeadlineUrgency("2026-12-12", false, ref).tone, "soon");
  assert.equal(computeDeadlineUrgency("2026-12-28", false, ref).tone, "upcoming");
  assert.equal(computeDeadlineUrgency("2026-12-06", true, ref).tone, "completed");
});

test("collectValidDeadlinesFromSaved only collects items with valid dates and skips duplicates", () => {
  const validHack: HackathonEvent = {
    id: "h-valid",
    sourcePlatform: "Unstop",
    verificationTier: "VERIFIED_PUBLIC_FEED",
    name: "Verified Hack",
    organizer: "PICT",
    description: "Desc",
    city: "Pune",
    venue: null,
    mode: "Online",
    startDate: null,
    startDateIso: null,
    registrationDeadline: "15 Dec 2026",
    registrationDeadlineIso: "2026-12-15T00:00:00+05:30",
    deadlineLabel: null,
    closingSoon: true,
    prizePool: null,
    eligibility: ["Students"],
    teamSizeLabel: null,
    minTeamSize: null,
    maxTeamSize: null,
    isFree: true,
    studentEligible: true,
    registrationStatus: "Open for Registration",
    registrationUrl: "https://unstop.com/h",
    officialSourceUrl: "https://unstop.com/h",
    lastVerifiedAt: "2026-12-08T00:00:00Z",
    featured: true,
    themes: [],
  };

  const undatedHack: HackathonEvent = {
    ...validHack,
    id: "h-nodate",
    name: "Undated Hack",
    registrationDeadline: null,
    registrationDeadlineIso: null,
  };

  const existing: DeadlineItem[] = [];
  const collected = collectValidDeadlinesFromSaved([validHack, undatedHack], [], existing);
  assert.equal(collected.length, 1);
  assert.equal(collected[0].sourceItemId, "h-valid");

  // Re-running with existing should produce 0 duplicates
  const secondRun = collectValidDeadlinesFromSaved([validHack], [], collected);
  assert.equal(secondRun.length, 0);
});

test("sortDeadlinesNearest places pending nearest deadlines first and completed last", () => {
  const list: DeadlineItem[] = [
    {
      id: "1",
      title: "Completed Early",
      category: "Exams",
      dueDateIso: "2026-12-09",
      completed: true,
      sourceType: "USER_CREATED",
      createdAt: "2026-12-08",
    },
    {
      id: "2",
      title: "Later Task",
      category: "Personal Tasks",
      dueDateIso: "2026-12-20",
      completed: false,
      sourceType: "USER_CREATED",
      createdAt: "2026-12-08",
    },
    {
      id: "3",
      title: "Sooner Task",
      category: "Hackathons",
      dueDateIso: "2026-12-10",
      completed: false,
      sourceType: "USER_CREATED",
      createdAt: "2026-12-08",
    },
  ];
  const sorted = sortDeadlinesNearest(list);
  assert.equal(sorted[0].id, "3");
  assert.equal(sorted[1].id, "2");
  assert.equal(sorted[2].id, "1");
});

test("mapStatusToOutcome & buildAuditReportMarkdown output PASS, FAIL, UNKNOWN cleanly", () => {
  assert.equal(mapStatusToOutcome("PASSED"), "PASS");
  assert.equal(mapStatusToOutcome("VIOLATED"), "FAIL");
  assert.equal(mapStatusToOutcome("MISSING / UNVERIFIED"), "UNKNOWN");

  const audit = runDeterministicAudit(
    "Maximum 4 members. Mandatory README.md.",
    "Team has 5 members."
  );
  const md = buildAuditReportMarkdown(audit);
  assert.ok(md.includes("CampusPilot AI — RuleTrap Compliance Report"));
  assert.ok(md.includes("[FAIL]"));
  assert.ok(md.includes("[UNKNOWN]"));
});
