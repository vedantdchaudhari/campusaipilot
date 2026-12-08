"use client";

import { useRef, useState } from "react";
import {
  ClipboardPaste,
  FileImage,
  FileText,
  FileUp,
  ListChecks,
  Loader2,
  ScanSearch,
  Sparkles,
  X,
} from "lucide-react";
import { extractFromUploadedNotice } from "@/lib/documentExtractor";
import { ResetButton } from "./ResetButton";

interface DualInputWorkspaceProps {
  officialRules: string;
  currentStatus: string;
  onChangeRules: (val: string) => void;
  onChangeStatus: (val: string) => void;
  onClearAll: () => void;
  onRunAudit: () => void;
  isAuditing: boolean;
}

const RULES_PLACEHOLDER = `Paste official hackathon rules, exam ordinances, or scholarship notices here — or drag & drop a .pdf, .docx, .txt, or notice screenshot (.png/.jpg/.webp) above...

Examples:
• "Public GitHub repo created after kickoff, max 4 members, max 10 MB repo size, 3-min unlisted YouTube/Loom demo (no Google Drive), mandatory README.md"
• "Minimum 75% attendance, Turnitin plagiarism < 15%, spiral-bound + PDF upload before 5:00 PM Dec 8, guide signature on certificate page"
• "CGPA >= 8.0, annual family income < ₹8,00,000 with Tehsildar certificate issued after April 2026, no active backlogs, Aadhaar-seeded bank account"`;

const STATUS_PLACEHOLDER = `Paste what you or your team have actually built, verified, or prepared so far...

Example:
"We have 5 members listed (including 1 mentor), repo is currently Private and 48 MB with node_modules committed, demo video is a 4m 15s Google Drive link."`;

const SAMPLE_SNIPPETS = [
  {
    label: "Load Sample: Hackathon Rules",
    rules:
      "Public GitHub repo created after kickoff, max 4 members, max 10 MB repo size, max 3-minute unlisted YouTube/Loom demo video (no Google Drive), mandatory README.md.",
    status:
      "5 team members listed, GitHub repo is Private and 48 MB with node_modules, demo video is 4m 15s on Google Drive.",
  },
  {
    label: "Load Sample: Exam Ordinance",
    rules:
      "Minimum 75% attendance, Turnitin plagiarism < 15%, spiral-bound hardcopy + PDF upload before 5:00 PM Dec 8, guide signature on certificate page, IEEE format.",
    status:
      "76% attendance, plagiarism is 14.5% (borderline), IEEE format done, PDF ready, guide hasn't signed certificate page yet, spiral binding isn't printed.",
  },
  {
    label: "Load Sample: Scholarship",
    rules:
      "CGPA >= 8.0, annual family income < ₹8,00,000 with Tehsildar certificate issued after April 2026, no active backlogs, bank account seeded with Aadhaar.",
    status:
      "CGPA 8.6, income ₹5.4L with May 2026 Tehsildar certificate, 0 active backlogs, Aadhaar-seeded SBI account verified.",
  },
];

function countLines(text: string): number {
  if (!text) return 0;
  return text.split(/\r?\n/).length;
}

export function DualInputWorkspace({
  officialRules,
  currentStatus,
  onChangeRules,
  onChangeStatus,
  onClearAll,
  onRunAudit,
  isAuditing,
}: DualInputWorkspaceProps) {
  const [pasteFeedback, setPasteFeedback] = useState<string | null>(null);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault();
      if (officialRules.trim() && !isAuditing) {
        onRunAudit();
      }
    }
  };

  const handlePaste = async (target: "rules" | "status") => {
    try {
      const text = await navigator.clipboard.readText();
      if (!text) return;
      if (target === "rules") {
        onChangeRules(text);
      } else {
        onChangeStatus(text);
      }
      setPasteFeedback(target);
      setTimeout(() => setPasteFeedback(null), 1400);
    } catch {
      // Clipboard read blocked by browser permissions
    }
  };

  const handleClearFile = () => {
    setUploadedFileName(null);
    setImagePreviewUrl(null);
    setUploadNotice(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const processFile = async (file: File) => {
    setUploadingFile(true);
    setUploadNotice(null);
    setImagePreviewUrl(null);
    setUploadedFileName(file.name);

    try {
      const extracted = await extractFromUploadedNotice(file);

      if (extracted.kind === "image" && extracted.imageDataUrl) {
        setImagePreviewUrl(extracted.imageDataUrl);
        try {
          const res = await fetch("/api/ai", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              action: "extract-image",
              imageDataUrl: extracted.imageDataUrl,
            }),
          });
          if (res.ok) {
            const data = (await res.json()) as {
              extractedText?: string | null;
              visionAvailable?: boolean;
              provider?: string | null;
              message?: string;
            };
            if (data.extractedText) {
              onChangeRules(data.extractedText);
              setUploadNotice(
                `Transcribed notice text from "${file.name}" via ${data.provider?.toUpperCase() || "Vision AI"}.`
              );
              return;
            }
            setUploadNotice(
              data.message ||
                `Image "${file.name}" loaded side-by-side. Type or paste key rules in the editor (or click Load Sample below).`
            );
            return;
          }
        } catch {
          // Offline fallback
        }
        setUploadNotice(
          `Image "${file.name}" preview ready. Transcribe visible rules beside the preview or use a Load Sample chip.`
        );
        return;
      }

      if (extracted.warning) {
        setUploadNotice(extracted.warning);
      } else if (extracted.text) {
        onChangeRules(extracted.text);
        setUploadNotice(
          `Extracted text from "${file.name}" (${extracted.kind.toUpperCase()}). Review before auditing.`
        );
      }
    } catch (err) {
      setUploadedFileName(null);
      setUploadNotice(
        err instanceof Error ? err.message : "Unable to read uploaded file."
      );
    } finally {
      setUploadingFile(false);
    }
  };

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) await processFile(file);
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) await processFile(file);
  };

  const handleFullReset = () => {
    handleClearFile();
    onClearAll();
  };

  return (
    <section className="space-y-3">
      {/* Quick Load Sample Chips */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-[#586182] dark:text-[#7882A6]">
          <Sparkles className="h-3 w-3 text-[#7AA2F7]" />
          Quick Sample:
        </span>
        {SAMPLE_SNIPPETS.map((sample) => (
          <button
            key={sample.label}
            type="button"
            onClick={() => {
              handleClearFile();
              onChangeRules(sample.rules);
              onChangeStatus(sample.status);
            }}
            className="rounded-full border border-[#C5CDE6] dark:border-[#292E47] bg-[#FFFFFF] dark:bg-[#1A1E32] px-2.5 py-1 text-[11px] font-medium text-[#1E243B] dark:text-[#C0CAF5] hover:border-[#3B5BDB] dark:hover:border-[#7AA2F7] transition-colors cursor-pointer"
          >
            {sample.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Step 1 Left Card: Official Rules / Notice Text + Multi-Format Dropzone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`flex flex-col rounded-xl border transition-colors overflow-hidden shadow-xs bg-[#FFFFFF] dark:bg-[#1A1E32] ${
            isDragging
              ? "border-[#3B5BDB] dark:border-[#7AA2F7] ring-2 ring-[#7AA2F7]/30"
              : "border-[#C5CDE6] dark:border-[#292E47]"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#C5CDE6] dark:border-[#292E47] bg-[#DCE2F2]/70 dark:bg-[#161A2B] px-3.5 py-2.5">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-[#3B5BDB] dark:text-[#7AA2F7]" />
              <label
                htmlFor="official-rules-input"
                className="text-xs font-semibold uppercase tracking-wider text-[#1E243B] dark:text-[#C0CAF5]"
              >
                Step 1 · Official Rules / Notice
              </label>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-mono text-[11px] text-[#586182] dark:text-[#7882A6]">
                {officialRules.length.toLocaleString()} chars · {countLines(officialRules)} lines
              </span>
              <button
                type="button"
                onClick={() => handlePaste("rules")}
                className="inline-flex items-center gap-1 rounded border border-[#C5CDE6] dark:border-[#292E47] bg-[#FFFFFF] dark:bg-[#1A1E32] px-2 py-0.5 text-[11px] text-[#1E243B] dark:text-[#C0CAF5] hover:border-[#3B5BDB] dark:hover:border-[#7AA2F7] cursor-pointer"
              >
                <ClipboardPaste className="h-3 w-3" />
                {pasteFeedback === "rules" ? "Pasted" : "Paste"}
              </button>
            </div>
          </div>

          {/* Multi-Format Upload Dropzone */}
          <div className="border-b border-[#C5CDE6] dark:border-[#292E47] bg-[#E6EAF5]/70 dark:bg-[#131624]/60 px-3.5 py-2 flex flex-wrap items-center justify-between gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.docx,.txt,.md,.jpeg,.jpg,.png,.webp,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain,image/*"
              onChange={handleFileSelected}
              className="hidden"
            />
            <div className="flex items-center gap-2 text-[11px] text-[#586182] dark:text-[#7882A6]">
              <FileUp className="h-3.5 w-3.5 text-[#3B5BDB] dark:text-[#7AA2F7] shrink-0" />
              <span>
                {uploadedFileName
                  ? `File: ${uploadedFileName}`
                  : "Drop .pdf, .docx, .txt, or .jpg/.png/.webp notice here"}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={uploadingFile}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1 rounded border border-[#3B5BDB]/40 dark:border-[#7AA2F7]/40 bg-[#3B5BDB]/10 dark:bg-[#7AA2F7]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#3B5BDB] dark:text-[#7AA2F7] hover:opacity-90 cursor-pointer"
              >
                {uploadingFile ? "Reading..." : "Upload File"}
              </button>
              {uploadedFileName && (
                <button
                  type="button"
                  onClick={handleClearFile}
                  className="inline-flex items-center gap-1 rounded border border-[#C5CDE6] dark:border-[#292E47] px-2 py-0.5 text-[11px] text-[#586182] dark:text-[#7882A6] hover:text-[#F7768E] cursor-pointer"
                >
                  <X className="h-3 w-3" />
                  Clear File
                </button>
              )}
            </div>
          </div>

          {uploadNotice && (
            <div className="border-b border-[#C5CDE6] dark:border-[#292E47] bg-[#7AA2F7]/10 px-3.5 py-1.5 text-[11px] text-[#1E243B] dark:text-[#C0CAF5]">
              {uploadNotice}
            </div>
          )}

          {/* Side-by-side Image Thumbnail Preview when image uploaded */}
          <div className={imagePreviewUrl ? "grid grid-cols-1 sm:grid-cols-12 flex-1" : "flex-1 flex flex-col"}>
            {imagePreviewUrl && (
              <div className="sm:col-span-5 border-b sm:border-b-0 sm:border-r border-[#C5CDE6] dark:border-[#292E47] bg-[#E6EAF5] dark:bg-[#131624] p-3 flex flex-col gap-2">
                <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase text-[#586182] dark:text-[#7882A6]">
                  <FileImage className="h-3 w-3 text-[#BB9AF7]" />
                  <span>Notice Preview</span>
                </div>
                <img
                  src={imagePreviewUrl}
                  alt={uploadedFileName || "Uploaded rule notice"}
                  className="max-h-56 w-full object-contain rounded border border-[#C5CDE6] dark:border-[#292E47] bg-black/5"
                />
              </div>
            )}

            <textarea
              id="official-rules-input"
              value={officialRules}
              onChange={(e) => onChangeRules(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={RULES_PLACEHOLDER}
              rows={9}
              className={`${imagePreviewUrl ? "sm:col-span-7" : "w-full"} flex-1 resize-y bg-transparent p-3.5 font-mono text-[12.5px] leading-relaxed text-[#1E243B] dark:text-[#C0CAF5] placeholder:font-sans placeholder:text-xs placeholder:text-[#586182]/70 dark:placeholder:text-[#7882A6]/60 focus:outline-none`}
            />
          </div>
        </div>

        {/* Step 2 Right Card: Your Current Progress / Status */}
        <div className="flex flex-col rounded-xl border border-[#C5CDE6] dark:border-[#292E47] bg-[#FFFFFF] dark:bg-[#1A1E32] overflow-hidden shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#C5CDE6] dark:border-[#292E47] bg-[#DCE2F2]/70 dark:bg-[#161A2B] px-3.5 py-2.5">
            <div className="flex items-center gap-2">
              <ListChecks className="h-4 w-4 text-[#0D9488] dark:text-[#73DACA]" />
              <label
                htmlFor="current-status-input"
                className="text-xs font-semibold uppercase tracking-wider text-[#1E243B] dark:text-[#C0CAF5]"
              >
                Step 2 · Your Current Progress / Status
              </label>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-[11px] text-[#586182] dark:text-[#7882A6]">
                {currentStatus.length.toLocaleString()} chars · {countLines(currentStatus)} lines
              </span>
              <button
                type="button"
                onClick={() => handlePaste("status")}
                className="inline-flex items-center gap-1 rounded border border-[#C5CDE6] dark:border-[#292E47] bg-[#FFFFFF] dark:bg-[#1A1E32] px-2 py-0.5 text-[11px] text-[#1E243B] dark:text-[#C0CAF5] hover:border-[#3B5BDB] dark:hover:border-[#7AA2F7] cursor-pointer"
              >
                <ClipboardPaste className="h-3 w-3" />
                {pasteFeedback === "status" ? "Pasted" : "Paste"}
              </button>
            </div>
          </div>
          <textarea
            id="current-status-input"
            value={currentStatus}
            onChange={(e) => onChangeStatus(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={STATUS_PLACEHOLDER}
            rows={10}
            className="w-full flex-1 resize-y bg-transparent p-3.5 font-mono text-[12.5px] leading-relaxed text-[#1E243B] dark:text-[#C0CAF5] placeholder:font-sans placeholder:text-xs placeholder:text-[#586182]/70 dark:placeholder:text-[#7882A6]/60 focus:outline-none"
          />
        </div>
      </div>

      {/* Action Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-1">
        <div className="text-xs text-[#586182] dark:text-[#7882A6] font-mono">
          Tip: Press{" "}
          <kbd className="rounded border border-[#C5CDE6] dark:border-[#292E47] bg-[#FFFFFF] dark:bg-[#1A1E32] px-1.5 py-0.5 text-[10px]">
            Ctrl
          </kbd>{" "}
          +{" "}
          <kbd className="rounded border border-[#C5CDE6] dark:border-[#292E47] bg-[#FFFFFF] dark:bg-[#1A1E32] px-1.5 py-0.5 text-[10px]">
            Enter
          </kbd>{" "}
          to audit. Missing facts are marked UNKNOWN rather than guessed.
        </div>
        <div className="flex items-center gap-2.5">
          <ResetButton onReset={handleFullReset} className="py-2.5 px-3.5" />
          <button
            type="button"
            disabled={!officialRules.trim() || isAuditing}
            onClick={onRunAudit}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#3B5BDB] dark:bg-[#7AA2F7] px-5 py-2.5 text-sm font-bold text-white dark:text-[#131624] hover:opacity-95 disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-sm cursor-pointer"
          >
            {isAuditing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Scanning Fine Print...</span>
              </>
            ) : (
              <>
                <ScanSearch className="h-4 w-4" />
                <span>Audit for Fine-Print Traps</span>
              </>
            )}
          </button>
        </div>
      </div>

      {isAuditing && (
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#C5CDE6] dark:bg-[#292E47]">
          <div className="h-full w-1/2 rounded-full bg-[#3B5BDB] dark:bg-[#7AA2F7] animate-pulse" />
        </div>
      )}
    </section>
  );
}
