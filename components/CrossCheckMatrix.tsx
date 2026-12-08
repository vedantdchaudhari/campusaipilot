"use client";

import { useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  HelpCircle,
  Info,
  XOctagon,
  Zap,
} from "lucide-react";
import { CheckStatus, RuleCheckItem } from "@/lib/types";

interface CrossCheckMatrixProps {
  checks: RuleCheckItem[];
}

type FilterOption = "ALL" | CheckStatus;

function renderRealityWithStrike(item: RuleCheckItem) {
  if (item.status !== "VIOLATED" || !item.violatedValue) {
    return item.currentReality;
  }

  const target = item.violatedValue.trim();
  const idx = item.currentReality.toLowerCase().indexOf(target.toLowerCase());
  if (idx === -1) {
    return (
      <>
        <span>{item.currentReality}</span>{" "}
        <span className="ml-1 inline-flex items-center rounded border border-[#F7768E]/45 bg-[#F7768E]/15 px-1.5 py-0.5 font-mono text-[11px] font-bold text-[#E11D48] dark:text-[#F7768E] line-through">
          {target}
        </span>
      </>
    );
  }

  const before = item.currentReality.slice(0, idx);
  const match = item.currentReality.slice(idx, idx + target.length);
  const after = item.currentReality.slice(idx + target.length);

  return (
    <>
      {before}
      <span className="inline-flex items-center rounded border border-[#F7768E]/45 bg-[#F7768E]/15 px-1.5 py-0.5 font-mono text-[11px] font-bold text-[#E11D48] dark:text-[#F7768E] line-through">
        {match}
      </span>
      {after}
    </>
  );
}

export function CrossCheckMatrix({ checks }: CrossCheckMatrixProps) {
  const [filter, setFilter] = useState<FilterOption>("ALL");

  const counts = {
    ALL: checks.length,
    VIOLATED: checks.filter((c) => c.status === "VIOLATED").length,
    "MISSING / UNVERIFIED": checks.filter(
      (c) => c.status === "MISSING / UNVERIFIED"
    ).length,
    PASSED: checks.filter((c) => c.status === "PASSED").length,
  };

  const filtered =
    filter === "ALL" ? checks : checks.filter((c) => c.status === filter);

  return (
    <section className="rounded-xl border border-[#C5CDE6] dark:border-[#292E47] bg-[#FFFFFF] dark:bg-[#1A1E32] overflow-hidden shadow-xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#C5CDE6] dark:border-[#292E47] bg-[#DCE2F2]/70 dark:bg-[#161A2B] px-4 py-3">
        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wider text-[#1E243B] dark:text-[#C0CAF5]">
            Rule vs. Reality Diff Cards
          </h3>
          <p className="text-xs text-[#586182] dark:text-[#7882A6]">
            Side-by-side constraint diffs highlighting supporting official rules
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { key: "ALL", label: "All" },
              { key: "VIOLATED", label: "FAIL" },
              { key: "MISSING / UNVERIFIED", label: "UNKNOWN" },
              { key: "PASSED", label: "PASS" },
            ] as const
          ).map((tab) => {
            const active = filter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilter(tab.key)}
                className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-[11px] font-medium transition-colors cursor-pointer ${
                  active
                    ? "border-[#3B5BDB] dark:border-[#7AA2F7] bg-[#3B5BDB] dark:bg-[#7AA2F7] text-white dark:text-[#131624]"
                    : "border-[#C5CDE6] dark:border-[#292E47] bg-[#FFFFFF] dark:bg-[#1A1E32] text-[#586182] dark:text-[#7882A6] hover:border-[#7AA2F7]/50"
                }`}
              >
                <span>{tab.label}</span>
                <span className="opacity-80">({counts[tab.key]})</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="divide-y divide-[#C5CDE6] dark:divide-[#292E47]">
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#586182] dark:text-[#7882A6]">
            No items match this filter.
          </div>
        ) : (
          filtered.map((item) => {
            const stampLabel =
              item.status === "VIOLATED"
                ? "FAIL • TRAP DETECTED"
                : item.borderline
                  ? "UNKNOWN • BORDERLINE"
                  : item.status === "MISSING / UNVERIFIED"
                    ? "UNKNOWN"
                    : "PASS";

            const statusConfig =
              item.status === "VIOLATED"
                ? {
                    stamp:
                      "border-[#F7768E]/50 bg-[#FDA4AF]/25 dark:bg-[#F7768E]/15 text-[#E11D48] dark:text-[#F7768E]",
                    rowAccent: "border-l-4 border-l-[#F7768E]",
                    connector: "text-[#F7768E] border-[#F7768E]/40 bg-[#F7768E]/10",
                    Icon: XOctagon,
                  }
                : item.status === "MISSING / UNVERIFIED" || item.borderline
                  ? {
                      stamp:
                        "border-[#E0AF68]/50 bg-[#FDE68A]/25 dark:bg-[#E0AF68]/15 text-[#B45309] dark:text-[#E0AF68]",
                      rowAccent: "border-l-4 border-l-[#E0AF68]",
                      connector: "text-[#E0AF68] border-[#E0AF68]/40 bg-[#E0AF68]/10",
                      Icon: item.borderline ? AlertTriangle : HelpCircle,
                    }
                  : {
                      stamp:
                        "border-[#73DACA]/50 bg-[#5EEAD4]/25 dark:bg-[#73DACA]/15 text-[#0D9488] dark:text-[#73DACA]",
                      rowAccent: "border-l-4 border-l-[#73DACA]",
                      connector: "text-[#73DACA] border-[#73DACA]/40 bg-[#73DACA]/10",
                      Icon: CheckCircle2,
                    };

            const severityStyle =
              item.severity === "HIGH"
                ? "border-[#F7768E]/35 bg-[#F7768E]/10 text-[#E11D48] dark:text-[#F7768E]"
                : item.severity === "MEDIUM"
                  ? "border-[#E0AF68]/35 bg-[#E0AF68]/10 text-[#B45309] dark:text-[#E0AF68]"
                  : "border-[#C5CDE6] dark:border-[#292E47] bg-[#E6EAF5] dark:bg-[#131624] text-[#586182] dark:text-[#7882A6]";

            const StatusIcon = statusConfig.Icon;

            return (
              <div
                key={item.id}
                className={`p-4 transition-colors hover:bg-[#E6EAF5]/60 dark:hover:bg-[#131624]/40 ${statusConfig.rowAccent}`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[#1E243B] dark:text-[#C0CAF5]">
                      {item.category}
                    </span>
                    {item.expectedHighlight && (
                      <span className="inline-flex items-center gap-1 rounded border border-[#C5CDE6] dark:border-[#292E47] bg-[#E6EAF5] dark:bg-[#131624] px-1.5 py-0.5 font-mono text-[10px] text-[#586182] dark:text-[#7882A6]">
                        <span>Target: {item.expectedHighlight}</span>
                        {item.violatedValue && item.status === "VIOLATED" && (
                          <>
                            <ArrowRight className="h-2.5 w-2.5 text-[#F7768E]" />
                            <span className="text-[#E11D48] dark:text-[#F7768E] line-through font-semibold">
                              {item.violatedValue}
                            </span>
                          </>
                        )}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider ${statusConfig.stamp}`}
                    >
                      <StatusIcon className="h-3 w-3" />
                      {stampLabel}
                    </span>
                    <span
                      className={`inline-flex items-center rounded border px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider ${severityStyle}`}
                    >
                      {item.severity}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] items-stretch gap-2.5 mb-2.5">
                  <div className="rounded-lg border border-[#3B5BDB]/25 dark:border-[#7AA2F7]/25 bg-[#3B5BDB]/[0.04] dark:bg-[#7AA2F7]/[0.06] p-3">
                    <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#3B5BDB] dark:text-[#7AA2F7] mb-1">
                      Supporting Official Rule
                    </div>
                    <p className="text-xs sm:text-sm text-[#1E243B] dark:text-[#C0CAF5] leading-relaxed">
                      {item.extractedRule}
                    </p>
                  </div>

                  <div className="flex items-center justify-center py-0.5 md:py-0">
                    <div
                      className={`inline-flex h-7 w-7 items-center justify-center rounded-full border ${statusConfig.connector}`}
                    >
                      <Zap className="h-3.5 w-3.5" />
                    </div>
                  </div>

                  <div className="rounded-lg border border-[#C5CDE6] dark:border-[#292E47] bg-[#E6EAF5] dark:bg-[#131624]/70 p-3">
                    <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#586182] dark:text-[#7882A6] mb-1">
                      Your Status
                    </div>
                    <p className="text-xs sm:text-sm text-[#1E243B] dark:text-[#C0CAF5] leading-relaxed font-medium">
                      {renderRealityWithStrike(item)}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2 rounded-md bg-[#DCE2F2] dark:bg-[#131624] px-3 py-2 text-xs text-[#586182] dark:text-[#7882A6]">
                  <Info className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold text-[#1E243B] dark:text-[#C0CAF5]">
                      Why It Traps Students:{" "}
                    </span>
                    {item.whyItTraps}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
