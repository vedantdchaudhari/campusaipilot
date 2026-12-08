"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileText,
  FolderOpen,
  History,
  Search,
  Trash2,
  X,
  XOctagon,
} from "lucide-react";
import { buildAuditReportMarkdown, downloadAuditReport } from "@/lib/reportExport";
import type { AuditResult, Verdict } from "@/lib/types";
import { EmptyStateIllustration } from "./EmptyStateIllustration";
import { ResetButton } from "./ResetButton";

interface AuditHistoryViewProps {
  history: AuditResult[];
  onOpenAudit: (audit: AuditResult) => void;
  onDeleteAudit: (id: string) => void;
  onClearAll: () => void;
}

export function AuditHistoryView({
  history,
  onOpenAudit,
  onDeleteAudit,
  onClearAll,
}: AuditHistoryViewProps) {
  const [reportAudit, setReportAudit] = useState<AuditResult | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [verdictFilter, setVerdictFilter] = useState<"ALL" | Verdict>("ALL");

  const filteredHistory = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return history.filter((item) => {
      if (verdictFilter !== "ALL" && item.verdict !== verdictFilter) return false;
      if (q && !item.title.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [history, searchQuery, verdictFilter]);

  const handleReset = () => {
    setSearchQuery("");
    setVerdictFilter("ALL");
    setConfirmClear(false);
  };

  return (
    <div className="space-y-5">
      <section className="rounded-xl border border-[#C5CDE6] dark:border-[#292E47] bg-[#FFFFFF] dark:bg-[#1A1E32] p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <History className="h-4 w-4 text-indigo-400" />
              <h2 className="text-base sm:text-lg font-bold text-[#1E243B] dark:text-[#C0CAF5]">
                RuleTrap Audit History ({history.length})
              </h2>
            </div>
            <p className="text-xs text-[#586182] dark:text-[#7882A6] mt-0.5">
              Dedicated compliance history for Rule Checker audits stored locally in your browser.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <ResetButton onReset={handleReset} />

            {history.length > 0 && (
              <div>
                {confirmClear ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmClear(false)}
                      className="rounded-lg border border-[#C5CDE6] dark:border-[#292E47] px-3 py-1.5 text-xs cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onClearAll();
                        setConfirmClear(false);
                      }}
                      className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                    >
                      Confirm Clear All
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmClear(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#C5CDE6] dark:border-[#292E47] px-3 py-1.5 text-xs font-medium text-[#586182] dark:text-[#C0CAF5] hover:border-red-500/40 hover:text-red-500 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Clear All History</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <div className="sm:col-span-7 relative">
            <Search className="h-4 w-4 text-[#586182] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search past audits by title..."
              aria-label="Search audit history"
              className="w-full rounded-lg border border-[#C5CDE6] dark:border-[#292E47] bg-[#E6EAF5] dark:bg-[#131624] pl-9 pr-3 py-2 text-xs text-[#1E243B] dark:text-[#C0CAF5] focus:outline-none focus:border-indigo-500"
            />
          </div>
          <select
            aria-label="Filter by compliance status"
            value={verdictFilter}
            onChange={(e) => setVerdictFilter(e.target.value as "ALL" | Verdict)}
            className="sm:col-span-5 rounded-lg border border-[#C5CDE6] dark:border-[#292E47] bg-white dark:bg-[#131624] px-3 py-2 font-mono text-xs text-[#1E243B] dark:text-[#C0CAF5]"
          >
            <option value="ALL">All Compliance Statuses</option>
            <option value="SAFE TO SUBMIT">SAFE TO SUBMIT</option>
            <option value="AT RISK">AT RISK</option>
            <option value="DISQUALIFICATION TRAP">DISQUALIFICATION TRAP</option>
          </select>
        </div>
      </section>

      {filteredHistory.length === 0 ? (
        <section className="rounded-xl border border-dashed border-[#C5CDE6] dark:border-[#292E47] bg-[#FFFFFF]/70 dark:bg-[#1A1E32]/70 p-8 text-center space-y-2">
          <EmptyStateIllustration variant="history" />
          <div className="text-sm font-semibold text-[#1E243B] dark:text-[#C0CAF5]">
            {history.length === 0
              ? "No Rule Checker audits saved yet"
              : "No audits match your search or status filter"}
          </div>
          <p className="text-xs text-[#586182] dark:text-[#7882A6]">
            {history.length === 0
              ? "Run an audit in the Rule Checker tab and it will appear here with PASS / FAIL / UNKNOWN counts and downloadable reports."
              : "Click Reset above to clear your search and status filters."}
          </p>
        </section>
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredHistory.map((item) => {
            const passCount = item.checks.filter((c) => c.status === "PASSED").length;
            const failCount = item.checks.filter((c) => c.status === "VIOLATED").length;
            const unknownCount = item.checks.filter(
              (c) => c.status === "MISSING / UNVERIFIED"
            ).length;

            const badgeClass =
              item.verdict === "DISQUALIFICATION TRAP"
                ? "border-red-500/40 bg-red-500/15 text-red-600 dark:text-red-400"
                : item.verdict === "AT RISK"
                  ? "border-amber-500/40 bg-amber-500/15 text-amber-700 dark:text-amber-300"
                  : "border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300";

            const VerdictIcon =
              item.verdict === "DISQUALIFICATION TRAP"
                ? XOctagon
                : item.verdict === "AT RISK"
                  ? AlertTriangle
                  : CheckCircle2;

            return (
              <article
                key={item.id}
                className="rounded-xl border border-[#C5CDE6] dark:border-[#292E47] bg-white/95 dark:bg-[#1A1E32]/90 p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {item.isDemo && (
                      <span className="rounded border border-[#7048E8]/40 dark:border-[#BB9AF7]/45 bg-[#7048E8]/10 dark:bg-[#BB9AF7]/15 px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#7048E8] dark:text-[#BB9AF7]">
                        DEMO SAMPLE
                      </span>
                    )}
                    <span
                      className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 font-mono text-[10px] font-bold ${badgeClass}`}
                    >
                      <VerdictIcon className="h-3 w-3" />
                      {item.verdict}
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-[#586182]">
                    {new Date(item.timestamp).toLocaleString()}
                  </span>
                </div>

                <h3 className="text-base font-bold text-[#1E243B] dark:text-[#C0CAF5] line-clamp-1">
                  {item.title}
                </h3>

                <div className="grid grid-cols-3 gap-2 font-mono text-[11px] text-center">
                  <div className="rounded border border-emerald-500/30 bg-emerald-500/10 py-1.5 text-emerald-700 dark:text-emerald-300 font-semibold">
                    {passCount} PASS
                  </div>
                  <div className="rounded border border-red-500/30 bg-red-500/10 py-1.5 text-red-600 dark:text-red-400 font-semibold">
                    {failCount} FAIL
                  </div>
                  <div className="rounded border border-amber-500/30 bg-amber-500/10 py-1.5 text-amber-700 dark:text-amber-300 font-semibold">
                    {unknownCount} UNKNOWN
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#C5CDE6] dark:border-[#292E47]">
                  <button
                    type="button"
                    onClick={() => onOpenAudit(item)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                  >
                    <FolderOpen className="h-3.5 w-3.5" />
                    <span>Open Previous Audit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setReportAudit(item)}
                    className="inline-flex items-center justify-center gap-1 rounded-lg border border-[#C5CDE6] dark:border-[#292E47] px-3 py-1.5 text-xs font-semibold text-[#1E243B] dark:text-[#C0CAF5] hover:bg-[#DCE2F2] dark:hover:bg-[#292E47] cursor-pointer"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    <span>View Report</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteAudit(item.id)}
                    aria-label={`Delete ${item.title}`}
                    className="rounded-lg border border-[#C5CDE6] dark:border-[#292E47] p-1.5 text-[#586182] hover:border-red-500/40 hover:text-red-500 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* Report Modal */}
      {reportAudit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setReportAudit(null)}
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
          />
          <div className="relative z-10 w-full max-w-2xl max-h-[85vh] flex flex-col rounded-2xl border border-[#C5CDE6] dark:border-[#292E47] bg-white dark:bg-[#1A1E32] p-5 space-y-3 shadow-2xl">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-bold text-[#1E243B] dark:text-[#C0CAF5]">
                Compliance Report — {reportAudit.title}
              </h3>
              <button
                type="button"
                onClick={() => setReportAudit(null)}
                className="rounded p-1 text-[#586182] hover:bg-[#C5CDE6] dark:hover:bg-[#292E47] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <pre className="flex-1 overflow-auto rounded-lg border border-[#C5CDE6] dark:border-[#292E47] bg-[#E6EAF5] dark:bg-[#131624] p-3.5 font-mono text-xs text-[#1E243B] dark:text-[#C0CAF5] whitespace-pre-wrap">
              {buildAuditReportMarkdown(reportAudit)}
            </pre>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => downloadAuditReport(reportAudit)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-xs font-bold text-white cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download Report (.md)</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
