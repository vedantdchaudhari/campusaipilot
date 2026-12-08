import test from "node:test";
import assert from "node:assert/strict";
import { DEMO_PRESETS } from "../lib/presets.ts";
import { runDeterministicAudit } from "../lib/trapScanner.ts";

test("Preset 1: National Hackathon triggers DISQUALIFICATION TRAP with exact violations", () => {
  const preset = DEMO_PRESETS[0];
  const result = runDeterministicAudit(preset.officialRules, preset.currentStatus, preset.title);

  assert.equal(result.verdict, "DISQUALIFICATION TRAP");
  assert.equal(result.engine, "deterministic");

  const byCategory = new Map(result.checks.map((c) => [c.category, c]));
  assert.equal(byCategory.get("Team Size Cap")?.status, "VIOLATED");
  assert.equal(byCategory.get("Team Size Cap")?.violatedValue, "5 members");
  assert.equal(byCategory.get("Repository Visibility")?.status, "VIOLATED");
  assert.equal(byCategory.get("Repository Visibility")?.violatedValue, "Private Repo");
  assert.equal(byCategory.get("Repo / File Size")?.status, "VIOLATED");
  assert.equal(byCategory.get("Repo / File Size")?.violatedValue, "48 MB");
  assert.equal(byCategory.get("Demo Video Length")?.status, "VIOLATED");
  assert.equal(byCategory.get("Demo Video Length")?.violatedValue, "4m 15s");
  assert.equal(byCategory.get("Video Hosting & Access")?.status, "VIOLATED");
  assert.equal(byCategory.get("Video Hosting & Access")?.violatedValue, "Google Drive");
  assert.equal(byCategory.get("Mandatory README.md")?.status, "MISSING / UNVERIFIED");
  assert.equal(byCategory.get("Repo Freshness")?.status, "MISSING / UNVERIFIED");

  assert.ok(result.checklist.length >= 6);
  assert.equal(result.checklist[0].severity, "HIGH");
});

test("Preset 2: Final Year Project & Exam Ordinance triggers AT RISK without false violations", () => {
  const preset = DEMO_PRESETS[1];
  const result = runDeterministicAudit(preset.officialRules, preset.currentStatus, preset.title);

  assert.equal(result.verdict, "AT RISK");
  assert.equal(
    result.checks.filter((c) => c.status === "VIOLATED").length,
    0,
    "Should have zero hard violations"
  );

  const byCategory = new Map(result.checks.map((c) => [c.category, c]));
  assert.equal(byCategory.get("Attendance Eligibility")?.status, "PASSED");
  assert.equal(byCategory.get("Attendance Eligibility")?.borderline, true);
  assert.equal(byCategory.get("Plagiarism Threshold")?.status, "MISSING / UNVERIFIED");
  assert.equal(byCategory.get("Plagiarism Threshold")?.borderline, true);
  assert.equal(byCategory.get("Guide Signature")?.status, "MISSING / UNVERIFIED");
  assert.equal(byCategory.get("Spiral-Bound Hardcopy")?.status, "MISSING / UNVERIFIED");
  assert.equal(byCategory.get("Formatting Standard")?.status, "PASSED");
});

test("Preset 3: Merit-cum-Means Scholarship triggers SAFE TO SUBMIT with 100% score", () => {
  const preset = DEMO_PRESETS[2];
  const result = runDeterministicAudit(preset.officialRules, preset.currentStatus, preset.title);

  assert.equal(result.verdict, "SAFE TO SUBMIT");
  assert.equal(result.complianceScore, 100);
  assert.equal(result.checklist.length, 0);
  assert.ok(result.checks.every((c) => c.status === "PASSED"));
});

test("Custom rules fallback detects violated, passed, and unaddressed custom clauses", () => {
  const customRules = `1. Applicants must attach a notarized anti-ragging affidavit.
2. Hostel clearance slip must be signed by the Warden.
3. Maximum 20 pages allowed in thesis appendix.`;

  const customStatus = `Notarized anti-ragging affidavit is attached and verified.
Hostel clearance slip is still pending signature from the Warden.
Appendix is 24 pages long.`;

  const result = runDeterministicAudit(customRules, customStatus);
  assert.equal(result.verdict, "DISQUALIFICATION TRAP");
  assert.ok(result.checks.some((c) => c.status === "PASSED"));
  assert.ok(result.checks.some((c) => c.status === "VIOLATED"));
});

test("Expired Tehsildar certificate (March 2026 vs after April 2026) is flagged as VIOLATED", () => {
  const rules =
    "Annual family income must be < ₹8,00,000 with valid Tehsildar certificate issued after April 2026.";
  const status =
    "Income is ₹4.5L with Tehsildar income certificate issued in March 2026.";

  const result = runDeterministicAudit(rules, status);
  assert.equal(result.verdict, "DISQUALIFICATION TRAP");
  const certCheck = result.checks.find((c) => c.category === "Income Certificate Validity");
  assert.equal(certCheck?.status, "VIOLATED");
});
