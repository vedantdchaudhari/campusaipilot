"use client";

import { Beaker, CheckCircle2, AlertTriangle, XOctagon } from "lucide-react";
import { DEMO_PRESETS } from "@/lib/presets";
import { DemoPreset } from "@/lib/types";

interface DemoPresetsBarProps {
  activePresetId: string | null;
  onSelectPreset: (preset: DemoPreset) => void;
}

export function DemoPresetsBar({
  activePresetId,
  onSelectPreset,
}: DemoPresetsBarProps) {
  return (
    <section
      aria-label="Demo Presets"
      className="rounded-xl border border-[#C5CDE6] dark:border-[#292E47] bg-[#FFFFFF] dark:bg-[#1A1E32] p-3.5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded bg-[#7048E8]/12 dark:bg-[#BB9AF7]/15 border border-[#7048E8]/30 dark:border-[#BB9AF7]/35 px-2 py-0.5 font-mono text-[11px] font-semibold tracking-wider text-[#7048E8] dark:text-[#BB9AF7]">
            <Beaker className="h-3 w-3" />
            DEMO SAMPLE
          </span>
          <span className="text-xs text-[#586182] dark:text-[#7882A6]">
            1-click campus scenarios to test RuleTrap compliance detection
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
        {DEMO_PRESETS.map((preset) => {
          const isActive = activePresetId === preset.id;
          const badgeStyle =
            preset.expectedTag === "DISQUALIFICATION TRAP"
              ? "text-[#E11D48] dark:text-[#F7768E] border-[#F7768E]/40 bg-[#FDA4AF]/20 dark:bg-[#F7768E]/12"
              : preset.expectedTag === "AT RISK"
                ? "text-[#B45309] dark:text-[#E0AF68] border-[#E0AF68]/40 bg-[#FDE68A]/25 dark:bg-[#E0AF68]/12"
                : "text-[#0D9488] dark:text-[#73DACA] border-[#73DACA]/40 bg-[#5EEAD4]/25 dark:bg-[#73DACA]/12";

          const TagIcon =
            preset.expectedTag === "DISQUALIFICATION TRAP"
              ? XOctagon
              : preset.expectedTag === "AT RISK"
                ? AlertTriangle
                : CheckCircle2;

          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => onSelectPreset(preset)}
              className={`group text-left rounded-lg border p-3 transition-all cursor-pointer ${
                isActive
                  ? "border-[#3B5BDB] dark:border-[#7AA2F7] bg-[#3B5BDB]/6 dark:bg-[#7AA2F7]/12 ring-1 ring-[#7AA2F7]/35"
                  : "border-[#C5CDE6] dark:border-[#292E47] bg-[#E6EAF5]/70 dark:bg-[#131624]/60 hover:border-[#3B5BDB]/60 dark:hover:border-[#7AA2F7]/60"
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#586182] dark:text-[#7882A6]">
                  {preset.badge}
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-[10px] font-medium ${badgeStyle}`}
                >
                  <TagIcon className="h-2.5 w-2.5" />
                  {preset.expectedTag}
                </span>
              </div>
              <div className="text-sm font-semibold text-[#1E243B] dark:text-[#C0CAF5] group-hover:text-[#3B5BDB] dark:group-hover:text-[#7AA2F7] transition-colors">
                {preset.title}
              </div>
              <div className="text-xs text-[#586182] dark:text-[#7882A6] mt-0.5 line-clamp-1">
                {preset.shortDesc}
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
