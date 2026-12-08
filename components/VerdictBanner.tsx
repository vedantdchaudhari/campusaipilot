"use client";

import { useState } from "react";
import {
  AlertOctagon,
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Cpu,
  Download,
  Flame,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { buildAuditReportMarkdown, downloadAuditReport } from "@/lib/reportExport";
import { AuditResult, Verdict } from "@/lib/types";

interface VerdictBannerProps {
  audit: AuditResult;
}

function getEffectiveVerdict(audit: AuditResult): Verdict {
  if (audit.checklist.length === 0) return audit.verdict;
  const unresolved = audit.checklist.filter((t) => !t.completed);
  if (unresolved.length === 0) return "SAFE TO SUBMIT";
  const hasUnresolvedHigh = unresolved.some((t) => t.severity === "HIGH");
  if (audit.verdict === "DISQUALIFICATION TRAP" && hasUnresolvedHigh) {
    return "DISQUALIFICATION TRAP";
  }
  return "AT RISK";
}

function RadialComplianceGauge({
  score,
  verdict,
  celebrating,
}: {
  score: number;
  verdict: Verdict;
  celebrating: boolean;
}) {
  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, score));
  const strokeDashoffset = circumference - (clamped / 100) * circumference;

  const strokeColor =
    verdict === "DISQUALIFICATION TRAP"
      ? "#F7768E"
      : verdict === "AT RISK"
        ? "#E0AF68"
        : "#73DACA";

  return (
    <div className="relative flex flex-col items-center justify-center">
      {celebrating && (
        <div className="pointer-events-none absolute -inset-3 flex items-center justify-center animate-celebrate">
          <svg viewBox="0 0 160 160" className="h-40 w-40" aria-hidden="true">
            <circle cx="24" cy="34" r="3" fill="#73DACA" />
            <circle cx="136" cy="28" r="3" fill="#7AA2F7" />
            <circle cx="144" cy="120" r="2.5" fill="#BB9AF7" />
            <circle cx="18" cy="118" r="2.5" fill="#E0AF68" />
          </svg>
        </div>
      )}

      <div className="relative h-32 w-32 flex items-center justify-center">
        <svg className="h-32 w-32 -rotate-90" viewBox="0 0 120 120" aria-label={`Compliance score ${clamped}%`}>
          <circle
            cx="60"
            cy="60"
            r={radius}
            fill="none"
            stroke="currentColor"
            className="text-[#C5CDE6] dark:text-[#292E47]"
            strokeWidth="10"
          />
          <circle
            cx="60"
            cy="60"
            r={radius}
            fill="none"
            stroke={strokeColor}
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            style={{
              transition: "stroke-dashoffset 650ms cubic-bezier(0.22, 1, 0.36, 1), stroke 350ms ease",
            }}
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span
            className="font-mono text-3xl font-extrabold tracking-tight"
            style={{ color: strokeColor }}
          >
            {clamped}%
          </span>
          <span className="font-mono text-[9px] font-semibold uppercase tracking-widest text-[#586182] dark:text-[#7882A6]">
            Readiness
          </span>
        </div>
      </div>
    </div>
  );
}

export function VerdictBanner({ audit }: VerdictBannerProps) {
  const [copied, setCopied] = useState(false);

  const totalTasks = audit.checklist.length;
  const resolvedTasks = audit.checklist.filter((t) => t.completed).length;
  const allResolved = totalTasks > 0 && resolvedTasks === totalTasks;
  const effectiveVerdict = getEffectiveVerdict(audit);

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
  const unknownCount = audit.checks.filter((c) => c.status === "MISSING / UNVERIFIED").length;
  const highCount = audit.checks.filter((c) => c.severity === "HIGH").length;
  const mediumCount = audit.checks.filter((c) => c.severity === "MEDIUM").length;
  const lowCount = audit.checks.filter((c) => c.severity === "LOW").length;
  const totalChecks = Math.max(1, audit.checks.length);

  const theme =
    effectiveVerdict === "DISQUALIFICATION TRAP"
      ? {
          border: "border-[#F7768E]/50",
          bg: "bg-[#FDA4AF]/15 dark:bg-[#F7768E]/10",
          badge: "bg-[#E11D48] dark:bg-[#F7768E] text-white dark:text-[#131624]",
          Icon: AlertOctagon,
        }
      : effectiveVerdict === "AT RISK"
        ? {
            border: "border-[#E0AF68]/50",
            bg: "bg-[#FDE68A]/20 dark:bg-[#E0AF68]/10",
            badge: "bg-[#B45309] dark:bg-[#E0AF68] text-white dark:text-[#131624]",
            Icon: AlertTriangle,
          }
        : {
            border: "border-[#73DACA]/55",
            bg: "bg-[#5EEAD4]/20 dark:bg-[#73DACA]/12",
            badge: "bg-[#0D9488] dark:bg-[#73DACA] text-white dark:text-[#131624]",
            Icon: CheckCircle2,
          };

  const VerdictIcon = theme.Icon;

  const handleCopyReport = async () => {
    try {
      await navigator.clipboard.writeText(buildAuditReportMarkdown(audit));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked
    }
  };

  return (
    <section
      aria-label="Overall Compliance Verdict"
      className={`relative overflow-hidden rounded-xl border ${theme.border} ${theme.bg} p-4 sm:p-5 transition-all duration-500`}
    >
      {audit.fallbackNotice && (
        <div className="mb-3 rounded-lg border border-[#E0AF68]/40 bg-[#E0AF68]/10 px-3 py-2 text-xs text-[#B45309] dark:text-[#E0AF68]">
          {audit.fallbackNotice}
        </div>
      )}

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 flex-1">
          <div className="shrink-0">
            <RadialComplianceGauge
              score={effectiveScore}
              verdict={effectiveVerdict}
              celebrating={allResolved}
            />
          </div>

          <div className="space-y-2.5 flex-1 text-center sm:text-left">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-mono text-xs font-bold tracking-wider ${theme.badge}`}
              >
                <VerdictIcon className="h-3.5 w-3.5" />
                {allResolved ? "SAFE TO SUBMIT (RESOLVED)" : audit.verdict}
              </span>

              {allResolved && audit.verdict !== "SAFE TO SUBMIT" && (
                <span className="inline-flex items-center gap-1 rounded-md border border-[#73DACA]/50 bg-[#73DACA]/15 px-2 py-0.5 font-mono text-[11px] font-semibold text-[#0D9488] dark:text-[#73DACA]">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  All {totalTasks} Fixes Checked
                </span>
              )}

              <span className="inline-flex items-center gap-1 rounded border border-[#C5CDE6] dark:border-[#292E47] bg-[#FFFFFF] dark:bg-[#1A1E32] px-2 py-0.5 font-mono text-[11px] text-[#586182] dark:text-[#7882A6]">
                {audit.engine === "deterministic" ? (
                  <>
                    <Cpu className="h-3 w-3" />
                    Local Rule Engine
                  </>
                ) : (
                  <>
                    <Sparkles className="h-3 w-3" />
                    Hybrid AI ({audit.engine.toUpperCase()})
                  </>
                )}
              </span>

              <span className="font-mono text-[11px] text-[#586182] dark:text-[#7882A6]">
                {new Date(audit.timestamp).toLocaleString()}
              </span>
            </div>

            <h2 className="text-lg sm:text-xl font-bold text-[#1E243B] dark:text-[#C0CAF5]">
              {audit.title}
            </h2>

            <p className="text-xs sm:text-sm text-[#1E243B]/85 dark:text-[#C0CAF5]/85 leading-relaxed">
              {audit.executiveSummary}
            </p>

            <div className="rounded-lg border border-[#C5CDE6] dark:border-[#292E47] bg-[#FFFFFF]/85 dark:bg-[#131624]/80 px-3 py-2 text-xs text-left">
              <span className="font-mono font-semibold uppercase tracking-wider text-[#586182] dark:text-[#7882A6] mr-2">
                {effectiveVerdict === "SAFE TO SUBMIT" ? "Status:" : "Biggest Threat:"}
              </span>
              <span className="text-[#1E243B] dark:text-[#C0CAF5] font-medium">
                {allResolved
                  ? "All flagged checklist tasks are checked off. Verify your official portal details before final submission."
                  : audit.biggestThreat}
              </span>
            </div>
          </div>
        </div>

        {/* Right: Risk Breakdown + PASS/FAIL/UNKNOWN + Actions */}
        <div className="flex flex-col justify-between gap-3 shrink-0 lg:w-64 border-t lg:border-t-0 lg:border-l border-[#C5CDE6] dark:border-[#292E47] pt-3 lg:pt-0 lg:pl-5">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-[#586182] dark:text-[#7882A6]">
              <span>Risk Breakdown</span>
              <span>{audit.checks.length} Checks</span>
            </div>

            <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-[#C5CDE6] dark:bg-[#292E47] p-0.5 gap-0.5">
              {highCount > 0 && (
                <div
                  className="h-full rounded-full bg-[#F7768E] transition-all duration-500"
                  style={{ width: `${(highCount / totalChecks) * 100}%` }}
                />
              )}
              {mediumCount > 0 && (
                <div
                  className="h-full rounded-full bg-[#E0AF68] transition-all duration-500"
                  style={{ width: `${(mediumCount / totalChecks) * 100}%` }}
                />
              )}
              {lowCount > 0 && (
                <div
                  className="h-full rounded-full bg-[#73DACA] transition-all duration-500"
                  style={{ width: `${(lowCount / totalChecks) * 100}%` }}
                />
              )}
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              <div className="flex items-center justify-center gap-1 rounded-md border border-[#F7768E]/35 bg-[#F7768E]/10 px-2 py-1 font-mono text-[10px] font-bold text-[#E11D48] dark:text-[#F7768E]">
                <Flame className="h-3 w-3" />
                <span>{highCount} HIGH</span>
              </div>
              <div className="flex items-center justify-center gap-1 rounded-md border border-[#E0AF68]/35 bg-[#E0AF68]/10 px-2 py-1 font-mono text-[10px] font-bold text-[#B45309] dark:text-[#E0AF68]">
                <AlertTriangle className="h-3 w-3" />
                <span>{mediumCount} MED</span>
              </div>
              <div className="flex items-center justify-center gap-1 rounded-md border border-[#73DACA]/35 bg-[#73DACA]/10 px-2 py-1 font-mono text-[10px] font-bold text-[#0D9488] dark:text-[#73DACA]">
                <ShieldCheck className="h-3 w-3" />
                <span>{lowCount} LOW</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-1.5 font-mono text-[10px] text-center">
            <div className="rounded border border-[#73DACA]/35 bg-[#5EEAD4]/25 dark:bg-[#73DACA]/12 py-1 text-[#0D9488] dark:text-[#73DACA] font-semibold">
              {passCount} PASS
            </div>
            <div className="rounded border border-[#F7768E]/35 bg-[#FDA4AF]/25 dark:bg-[#F7768E]/12 py-1 text-[#E11D48] dark:text-[#F7768E] font-semibold">
              {failCount} FAIL
            </div>
            <div className="rounded border border-[#E0AF68]/35 bg-[#FDE68A]/25 dark:bg-[#E0AF68]/12 py-1 text-[#B45309] dark:text-[#E0AF68] font-semibold">
              {unknownCount} UNKNOWN
            </div>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={handleCopyReport}
              className="inline-flex items-center justify-center gap-1 rounded-lg border border-[#C5CDE6] dark:border-[#292E47] bg-[#FFFFFF] dark:bg-[#1A1E32] px-2.5 py-2 text-xs font-medium text-[#1E243B] dark:text-[#C0CAF5] hover:border-[#3B5BDB] dark:hover:border-[#7AA2F7] transition-colors cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#73DACA]" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => downloadAuditReport(audit)}
              className="inline-flex items-center justify-center gap-1 rounded-lg border border-[#7048E8]/40 dark:border-[#BB9AF7]/40 bg-[#7048E8]/12 dark:bg-[#BB9AF7]/15 px-2.5 py-2 text-xs font-semibold text-[#7048E8] dark:text-[#BB9AF7] hover:opacity-90 transition-colors cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Download</span>
            </button>
          </div>
        </div>
      </div>

      <p className="mt-3 pt-2.5 border-t border-[#C5CDE6] dark:border-[#292E47] text-[11px] text-[#586182] dark:text-[#7882A6]">
        Honesty Notice: RuleTrap compares extracted constraints against your entered status and marks insufficient facts as <span className="font-mono font-semibold">UNKNOWN</span> rather than guessing. Always confirm official organizer circulars before final submission.
      </p>
    </section>
  );
}
