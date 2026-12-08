import type { AuditResult, CheckStatus, ConditionOutcome } from "./types";

export function mapStatusToOutcome(status: CheckStatus): ConditionOutcome {
  if (status === "PASSED") return "PASS";
  if (status === "VIOLATED") return "FAIL";
  return "UNKNOWN";
}

export function buildAuditReportMarkdown(audit: AuditResult): string {
  const totalTasks = audit.checklist.length;
  const resolvedTasks = audit.checklist.filter((t) => t.completed).length;
  const allResolved = totalTasks > 0 && resolvedTasks === totalTasks;
  const effectiveScore =
    totalTasks > 0
      ? Math.min(
          100,
          Math.round(
            audit.complianceScore +
              ((100 - audit.complianceScore) * resolvedTasks) / totalTasks
          )
        )
      : audit.complianceScore;

  const passCount = audit.checks.filter((c) => c.status === "PASSED").length;
  const failCount = audit.checks.filter((c) => c.status === "VIOLATED").length;
  const unknownCount = audit.checks.filter(
    (c) => c.status === "MISSING / UNVERIFIED"
  ).length;

  const lines = [
    `# CampusPilot AI — RuleTrap Compliance Report`,
    `Title: ${audit.title}`,
    `Generated: ${new Date(audit.timestamp).toLocaleString()}`,
    `Risk Verdict: ${allResolved ? "SAFE TO SUBMIT (All Checklist Fixes Resolved)" : audit.verdict}`,
    `Compliance Readiness Score: ${effectiveScore}%`,
    `Condition Breakdown: ${passCount} PASS | ${failCount} FAIL | ${unknownCount} UNKNOWN`,
    `Biggest Threat: ${audit.biggestThreat}`,
    "",
    "> Disclaimer: This report checks extracted constraints against user-provided details. Insufficient data is marked UNKNOWN rather than guessed and does not guarantee official eligibility.",
    "",
    "## Rule vs. Reality Cross-Check",
    ...audit.checks.map(
      (c) =>
        `- [${mapStatusToOutcome(c.status)}] (${c.severity}) **${c.category}**\n  - Official Rule: ${c.extractedRule}\n  - User Status: ${c.currentReality}\n  - Trap Mechanism: ${c.whyItTraps}`
    ),
    "",
    "## Actionable Correction Checklist",
    ...(audit.checklist.length === 0
      ? ["- No unresolved traps detected in extracted clauses."]
      : audit.checklist.map(
          (t) =>
            `- [${t.completed ? "x" : " "}] (${t.severity}) **${t.title}**: ${t.actionStep}`
        )),
  ];

  return lines.join("\n");
}

export function downloadAuditReport(audit: AuditResult): void {
  if (typeof window === "undefined") return;
  const markdown = buildAuditReportMarkdown(audit);
  const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const slug = audit.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48);
  const a = document.createElement("a");
  a.href = url;
  a.download = `ruletrap-report-${slug || "audit"}.md`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
