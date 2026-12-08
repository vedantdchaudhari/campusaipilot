"use client";

import { CheckSquare, ShieldCheck, Sparkles, Square, Wrench } from "lucide-react";
import { ChecklistTask } from "@/lib/types";

interface FixPlanChecklistProps {
  checklist: ChecklistTask[];
  onToggleTask: (taskId: string) => void;
}

function ProgressRing({ percent, allDone }: { percent: number; allDone: boolean }) {
  const radius = 15;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (percent / 100) * circumference;

  return (
    <div className="relative h-9 w-9 flex items-center justify-center shrink-0">
      <svg className="h-9 w-9 -rotate-90" viewBox="0 0 38 38" aria-hidden="true">
        <circle
          cx="19"
          cy="19"
          r={radius}
          fill="none"
          stroke="currentColor"
          className="text-[#C5CDE6] dark:text-[#292E47]"
          strokeWidth="3.5"
        />
        <circle
          cx="19"
          cy="19"
          r={radius}
          fill="none"
          stroke={allDone ? "#73DACA" : "#7AA2F7"}
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{
            transition: "stroke-dashoffset 450ms ease, stroke 300ms ease",
          }}
        />
      </svg>
      <span className="absolute font-mono text-[9px] font-bold text-[#1E243B] dark:text-[#C0CAF5]">
        {percent}%
      </span>
    </div>
  );
}

export function FixPlanChecklist({
  checklist,
  onToggleTask,
}: FixPlanChecklistProps) {
  const total = checklist.length;
  const resolved = checklist.filter((t) => t.completed).length;
  const percent = total > 0 ? Math.round((resolved / total) * 100) : 100;
  const allDone = total === 0 || resolved === total;

  return (
    <section
      className={`rounded-xl border overflow-hidden shadow-xs h-fit transition-all duration-500 bg-[#FFFFFF] dark:bg-[#1A1E32] ${
        allDone
          ? "border-[#73DACA]/55"
          : "border-[#C5CDE6] dark:border-[#292E47]"
      }`}
    >
      <div className="border-b border-[#C5CDE6] dark:border-[#292E47] bg-[#DCE2F2]/70 dark:bg-[#161A2B] px-4 py-3">
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <div className="flex items-center gap-2.5">
            <ProgressRing percent={percent} allDone={allDone} />
            <div>
              <div className="flex items-center gap-1.5">
                <Wrench className="h-3.5 w-3.5 text-[#7048E8] dark:text-[#BB9AF7]" />
                <h3 className="text-sm font-semibold uppercase tracking-wider text-[#1E243B] dark:text-[#C0CAF5]">
                  Actionable Fix Plan
                </h3>
              </div>
              <span
                className={`font-mono text-xs font-semibold ${
                  allDone
                    ? "text-[#0D9488] dark:text-[#73DACA]"
                    : "text-[#586182] dark:text-[#7882A6]"
                }`}
              >
                {resolved} of {total} Traps Resolved
              </span>
            </div>
          </div>

          {allDone && total > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full border border-[#73DACA]/40 bg-[#73DACA]/15 px-2 py-0.5 font-mono text-[10px] font-bold text-[#0D9488] dark:text-[#73DACA]">
              <Sparkles className="h-3 w-3" />
              RESOLVED
            </span>
          )}
        </div>

        <div className="h-2 w-full rounded-full bg-[#C5CDE6] dark:bg-[#292E47] overflow-hidden">
          <div
            className={`h-full transition-all duration-400 ${
              allDone ? "bg-[#73DACA]" : "bg-[#7AA2F7]"
            }`}
            style={{ width: `${percent}%` }}
          />
        </div>
        <div className="mt-1.5 flex items-center justify-between font-mono text-[10px] text-[#586182] dark:text-[#7882A6]">
          <span>
            {total === 0
              ? "NO UNRESOLVED TRAPS IN EXTRACTED RULES"
              : allDone
                ? "ALL FLAGGED ITEMS RESOLVED"
                : "ORDERED BY PRIORITY (HIGH → LOW)"}
          </span>
          <span>{percent}%</span>
        </div>
      </div>

      <div className="divide-y divide-[#C5CDE6] dark:divide-[#292E47]">
        {total === 0 ? (
          <div className="p-6 text-center space-y-2">
            <ShieldCheck className="h-8 w-8 text-[#73DACA] mx-auto" />
            <div className="text-sm font-semibold text-[#1E243B] dark:text-[#C0CAF5]">
              Zero Extracted Traps
            </div>
            <p className="text-xs text-[#586182] dark:text-[#7882A6]">
              Extracted constraints matched your current status. Double-check official notices before final submission.
            </p>
          </div>
        ) : (
          checklist.map((task) => {
            const sevBadge =
              task.severity === "HIGH"
                ? "border-[#F7768E]/35 bg-[#F7768E]/10 text-[#E11D48] dark:text-[#F7768E]"
                : task.severity === "MEDIUM"
                  ? "border-[#E0AF68]/35 bg-[#E0AF68]/10 text-[#B45309] dark:text-[#E0AF68]"
                  : "border-[#C5CDE6] dark:border-[#292E47] bg-[#E6EAF5] dark:bg-[#131624] text-[#586182] dark:text-[#7882A6]";

            return (
              <button
                key={task.id}
                type="button"
                onClick={() => onToggleTask(task.id)}
                className={`w-full text-left p-3.5 flex items-start gap-3 transition-all cursor-pointer hover:bg-[#E6EAF5]/70 dark:hover:bg-[#131624]/45 ${
                  task.completed ? "opacity-60" : ""
                }`}
              >
                <span className="mt-0.5 shrink-0">
                  {task.completed ? (
                    <CheckSquare className="h-4.5 w-4.5 text-[#73DACA]" />
                  ) : (
                    <Square className="h-4.5 w-4.5 text-[#586182] dark:text-[#7882A6]" />
                  )}
                </span>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span
                      className={`text-xs sm:text-sm font-semibold ${
                        task.completed
                          ? "line-through text-[#586182] dark:text-[#7882A6]"
                          : "text-[#1E243B] dark:text-[#C0CAF5]"
                      }`}
                    >
                      {task.title}
                    </span>
                    <span
                      className={`shrink-0 rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold ${sevBadge}`}
                    >
                      {task.severity}
                    </span>
                  </div>
                  <p className="text-xs text-[#586182] dark:text-[#7882A6] leading-relaxed">
                    {task.actionStep}
                  </p>
                </div>
              </button>
            );
          })
        )}
      </div>
    </section>
  );
}
