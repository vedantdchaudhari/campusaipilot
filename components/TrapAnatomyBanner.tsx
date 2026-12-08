"use client";

import { useState } from "react";
import { CheckCircle2, Cpu, FileSearch, ShieldAlert } from "lucide-react";

interface TrapAnatomyBannerProps {
  hasInputs: boolean;
  isAuditing: boolean;
  hasAudit: boolean;
  allResolved: boolean;
}

const PIPELINE_NODES = [
  {
    id: "input",
    label: "Notice / File Upload",
    detail: "Reads pasted rules, .pdf, .docx, .txt, or notice images.",
    accent: "text-[#3B5BDB] dark:text-[#7AA2F7] border-[#7AA2F7]/45 bg-[#7AA2F7]/12",
    Icon: FileSearch,
  },
  {
    id: "parser",
    label: "Constraint Parser",
    detail: "Normalizes limits (MB/GB, m/s, INR, CGPA, dates) against your status.",
    accent: "text-[#7048E8] dark:text-[#BB9AF7] border-[#BB9AF7]/45 bg-[#BB9AF7]/12",
    Icon: Cpu,
  },
  {
    id: "detector",
    label: "RuleTrap Detector",
    detail: "Flags PASS, FAIL, and UNKNOWN items without guessing.",
    accent: "text-[#B45309] dark:text-[#E0AF68] border-[#E0AF68]/45 bg-[#E0AF68]/12",
    Icon: ShieldAlert,
  },
  {
    id: "checklist",
    label: "Safe Checklist",
    detail: "Creates a severity-ordered fix plan saved in localStorage.",
    accent: "text-[#0D9488] dark:text-[#73DACA] border-[#73DACA]/45 bg-[#73DACA]/12",
    Icon: CheckCircle2,
  },
] as const;

export function TrapAnatomyBanner({
  hasInputs,
  isAuditing,
  hasAudit,
  allResolved,
}: TrapAnatomyBannerProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const activeStageIndex = allResolved
    ? 3
    : hasAudit
      ? 2
      : isAuditing
        ? 1
        : hasInputs
          ? 0
          : -1;

  const activeNode =
    PIPELINE_NODES.find((n) => n.id === hoveredId) ??
    (activeStageIndex !== -1 ? PIPELINE_NODES[activeStageIndex] : null);

  return (
    <section
      aria-label="RuleTrap Pipeline Flow"
      className="relative overflow-hidden rounded-xl border border-[#C5CDE6] dark:border-[#292E47] bg-[#FFFFFF] dark:bg-[#1A1E32] p-3.5 sm:p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#586182] dark:text-[#7882A6]">
            RuleTrap Pipeline
          </span>
          <span className="h-1 w-1 rounded-full bg-[#7882A6]" />
          <span className="text-xs text-[#586182] dark:text-[#7882A6]">
            {activeNode
              ? activeNode.detail
              : "Low-strain compliance scan flow — hover a stage or load a sample."}
          </span>
        </div>
        <span className="font-mono text-[10px] font-semibold text-[#0D9488] dark:text-[#73DACA]">
          {allResolved
            ? "STAGE 4/4 • READY"
            : hasAudit
              ? "STAGE 3/4 • SCANNED"
              : hasInputs
                ? "STAGE 1/4 • INPUT READY"
                : "STANDBY"}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 items-center gap-2">
        {PIPELINE_NODES.map((node, index) => {
          const Icon = node.Icon;
          const isStageActive = index <= activeStageIndex || hoveredId === node.id;

          return (
            <div key={node.id} className="contents">
              <button
                type="button"
                onMouseEnter={() => setHoveredId(node.id)}
                onMouseLeave={() => setHoveredId(null)}
                onFocus={() => setHoveredId(node.id)}
                onBlur={() => setHoveredId(null)}
                className={`flex items-center gap-2.5 rounded-lg border px-3 py-2 text-left transition-all cursor-pointer ${
                  isStageActive
                    ? node.accent
                    : "border-[#C5CDE6] dark:border-[#292E47] bg-[#E6EAF5] dark:bg-[#131624]/60 text-[#586182] dark:text-[#7882A6] hover:border-[#7AA2F7]/50"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="font-mono text-[11px] font-semibold leading-tight">
                  {node.label}
                </span>
              </button>

              {index < PIPELINE_NODES.length - 1 && (
                <div className="hidden lg:flex items-center justify-center" aria-hidden="true">
                  <svg viewBox="0 0 64 20" className="w-full h-5 overflow-visible">
                    <line
                      x1="2"
                      y1="10"
                      x2="56"
                      y2="10"
                      stroke="currentColor"
                      className="text-[#C5CDE6] dark:text-[#292E47]"
                      strokeWidth="1.5"
                    />
                    <line
                      x1="2"
                      y1="10"
                      x2="56"
                      y2="10"
                      stroke={index === 2 ? "#73DACA" : index === 1 ? "#BB9AF7" : "#7AA2F7"}
                      strokeWidth="2"
                      strokeLinecap="round"
                      className="animate-pulse-flow"
                    />
                    <path
                      d="M52 5L60 10L52 15"
                      fill="none"
                      stroke={index === 2 ? "#73DACA" : index === 1 ? "#BB9AF7" : "#7AA2F7"}
                      strokeWidth="1.75"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
