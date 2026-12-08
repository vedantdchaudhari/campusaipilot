import type {
  AuditResult,
  CheckStatus,
  ChecklistTask,
  RuleCheckItem,
  Severity,
  Verdict,
} from "./types";

interface ClauseEntry {
  text: string;
  lower: string;
  matchedBySpecialized: boolean;
}

const MONTHS: Record<string, number> = {
  january: 1,
  jan: 1,
  february: 2,
  feb: 2,
  march: 3,
  mar: 3,
  april: 4,
  apr: 4,
  may: 5,
  june: 6,
  jun: 6,
  july: 7,
  jul: 7,
  august: 8,
  aug: 8,
  september: 9,
  sep: 9,
  sept: 9,
  october: 10,
  oct: 10,
  november: 11,
  nov: 11,
  december: 12,
  dec: 12,
};

const STOPWORDS = new Set([
  "the",
  "and",
  "for",
  "with",
  "that",
  "this",
  "from",
  "must",
  "should",
  "shall",
  "will",
  "are",
  "was",
  "were",
  "have",
  "has",
  "had",
  "been",
  "being",
  "your",
  "their",
  "all",
  "any",
  "per",
  "not",
  "only",
  "into",
  "onto",
  "upon",
  "before",
  "after",
  "during",
  "above",
  "below",
  "under",
  "over",
  "between",
  "within",
  "without",
  "both",
  "each",
  "every",
  "other",
  "such",
  "than",
  "then",
  "also",
  "more",
  "most",
  "less",
  "least",
  "rules",
  "rule",
  "official",
  "submission",
  "applicant",
  "student",
  "students",
  "team",
  "required",
  "mandatory",
  "include",
  "including",
  "ensure",
  "strictly",
  "valid",
  "current",
  "status",
  "report",
  "page",
]);

const NEGATION_PATTERN =
  /\b(not|no|never|hasn't|hasnt|haven't|havent|isn't|isnt|aren't|arent|didn't|didnt|won't|wont|can't|cant|pending|missing|without|incomplete|todo|to-do|unverified|unsigned|yet|failed|haven’t|hasn’t|isn’t)\b/i;

const POSITIVE_PATTERN =
  /\b(done|ready|completed|complete|verified|confirmed|signed|printed|uploaded|submitted|attached|included|active|passed|yes|valid|approved|obtained)\b/i;

function splitClauses(text: string): ClauseEntry[] {
  const rawLines = text
    .split(/\r?\n+/)
    .flatMap((line) => line.split(/(?<=[.!?])\s+(?=[A-Z0-9])/))
    .map((s) => s.trim())
    .filter((s) => s.length >= 12);

  return rawLines.map((line) => ({
    text: line.replace(/^\d+[\.)]\s*/, "").trim(),
    lower: line.toLowerCase(),
    matchedBySpecialized: false,
  }));
}

function findClause(clauses: ClauseEntry[], pattern: RegExp): ClauseEntry | undefined {
  return clauses.find((c) => pattern.test(c.lower));
}

function markClauses(clauses: ClauseEntry[], pattern: RegExp): string {
  const matched = clauses.filter((c) => pattern.test(c.lower));
  matched.forEach((c) => {
    c.matchedBySpecialized = true;
  });
  return matched[0]?.text ?? "";
}

function findStatusSnippet(statusText: string, keywords: RegExp): string {
  const sentences = statusText
    .split(/\r?\n+|(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const hit = sentences.find((s) => keywords.test(s.toLowerCase()));
  return hit ?? "";
}

function parseMoneyAmount(rawNumber: string, unit?: string): number {
  const clean = Number(rawNumber.replace(/,/g, ""));
  if (Number.isNaN(clean)) return NaN;
  const u = (unit ?? "").toLowerCase().trim();
  if (u === "l" || u === "lac" || u === "lakh" || u === "lakhs") {
    return clean * 100000;
  }
  if (u === "cr" || u === "crore" || u === "crores") {
    return clean * 10000000;
  }
  if (u === "k") {
    return clean * 1000;
  }
  return clean;
}

function formatINR(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}

function parseDurationToSeconds(text: string): { seconds: number; label: string } | null {
  const minSec = text.match(/(\d+(?:\.\d+)?)\s*(?:m|min|mins|minute|minutes)\s*(\d+)\s*(?:s|sec|secs|second|seconds)/i);
  if (minSec) {
    const mins = Number(minSec[1]);
    const secs = Number(minSec[2]);
    return {
      seconds: Math.round(mins * 60 + secs),
      label: `${mins}m ${secs}s`,
    };
  }
  const minOnly = text.match(/(\d+(?:\.\d+)?)\s*[-\s]?(?:m|min|mins|minute|minutes)\b/i);
  if (minOnly) {
    const mins = Number(minOnly[1]);
    return {
      seconds: Math.round(mins * 60),
      label: `${mins}m`,
    };
  }
  const secOnly = text.match(/(\d+)\s*(?:s|sec|secs|second|seconds)\b/i);
  if (secOnly) {
    const secs = Number(secOnly[1]);
    return {
      seconds: secs,
      label: `${secs}s`,
    };
  }
  return null;
}

function parseMonthYear(text: string): { month: number; year: number; label: string } | null {
  const regex =
    /\b(january|jan|february|feb|march|mar|april|apr|may|june|jun|july|jul|august|aug|september|sept|sep|october|oct|november|nov|december|dec)\s+(\d{4})\b/i;
  const match = text.match(regex);
  if (!match) return null;
  const monthKey = match[1].toLowerCase();
  const month = MONTHS[monthKey];
  const year = Number(match[2]);
  if (!month || Number.isNaN(year)) return null;
  return { month, year, label: `${match[1]} ${year}` };
}

function severityRank(sev: Severity): number {
  if (sev === "HIGH") return 0;
  if (sev === "MEDIUM") return 1;
  return 2;
}

function statusRank(status: CheckStatus): number {
  if (status === "VIOLATED") return 0;
  if (status === "MISSING / UNVERIFIED") return 1;
  return 2;
}

function deriveTitle(officialRules: string): string {
  const firstLine = officialRules
    .split(/\r?\n/)
    .map((l) => l.trim())
    .find((l) => l.length > 4);
  if (!firstLine) return "Custom Compliance Audit";
  const cleaned = firstLine.replace(/[:\-—]+$/, "").trim();
  return cleaned.length > 54 ? `${cleaned.slice(0, 51)}...` : cleaned;
}

export function runDeterministicAudit(
  officialRules: string,
  currentStatus: string,
  customTitle?: string
): AuditResult {
  const rulesText = officialRules.trim();
  const statusText = currentStatus.trim();
  const rulesLower = rulesText.toLowerCase();
  const statusLower = statusText.toLowerCase();

  const clauses = splitClauses(rulesText);
  const checks: RuleCheckItem[] = [];
  let idSeq = 1;
  const nextId = () => `chk-${idSeq++}`;

  // 1. TEAM SIZE CAP
  const teamRuleRegex =
    /(?:max(?:imum)?|up\s*to|no\s*more\s*than|<=|≤)\s*(\d+)\s*(?:team\s*)?(?:members?|teammates?|participants?|students?|people)/i;
  const teamMatch = rulesText.match(teamRuleRegex);
  if (teamMatch) {
    const maxMembers = Number(teamMatch[1]);
    const ruleClause = markClauses(clauses, /member|team\s*size|teammate|participant/i);
    const snippet = findStatusSnippet(statusText, /member|team|roster|mentor|developer/i);
    const statusCountMatch =
      statusText.match(/(\d+)\s*(?:team\s*)?(?:members?|teammates?|participants?|people)/i) ||
      statusText.match(/team\s*(?:of|has|size)\s*(\d+)/i);

    if (statusCountMatch) {
      const actual = Number(statusCountMatch[1]);
      if (actual > maxMembers) {
        checks.push({
          id: nextId(),
          category: "Team Size Cap",
          extractedRule: ruleClause || `Maximum ${maxMembers} members per team.`,
          currentReality: snippet || `${actual} members currently listed.`,
          status: "VIOLATED",
          severity: "HIGH",
          expectedHighlight: `Max ${maxMembers} members`,
          violatedValue: `${actual} members`,
          whyItTraps:
            "Organizers auto-reject rosters exceeding the cap — counting mentors or designers on the portal still triggers hard disqualification.",
        });
      } else {
        checks.push({
          id: nextId(),
          category: "Team Size Cap",
          extractedRule: ruleClause || `Maximum ${maxMembers} members per team.`,
          currentReality: snippet || `${actual} members confirmed.`,
          status: "PASSED",
          severity: "LOW",
          expectedHighlight: `Max ${maxMembers} members`,
          violatedValue: `${actual} members`,
          whyItTraps:
            "Rosters that quietly add mentors or non-coding contributors often breach hard team limits.",
        });
      }
    } else {
      checks.push({
        id: nextId(),
        category: "Team Size Cap",
        extractedRule: ruleClause || `Maximum ${maxMembers} members per team.`,
        currentReality: "Exact team headcount not stated in your current status.",
        status: "MISSING / UNVERIFIED",
        severity: "MEDIUM",
        whyItTraps:
          "Unverified portal rosters often include an extra advisor or inactive teammate.",
      });
    }
  }

  // 2. REPOSITORY / FILE SIZE LIMIT
  const sizeRuleRegex =
    /(?:max(?:imum)?|not\s*exceed|under|below|<=|≤|<)\s*(\d+(?:\.\d+)?)\s*(mb|gb|kb)\b/i;
  const sizeMatch = rulesText.match(sizeRuleRegex);
  if (sizeMatch) {
    const rawLimit = Number(sizeMatch[1]);
    const unit = sizeMatch[2].toUpperCase();
    const limitMB = unit === "GB" ? rawLimit * 1024 : unit === "KB" ? rawLimit / 1024 : rawLimit;
    const ruleClause = markClauses(clauses, /(?:repo(?:sitory)?|file|upload|zip).*size|\b\d+\s*(?:mb|gb)\b/i);
    const snippet = findStatusSnippet(statusText, /\b\d+(?:\.\d+)?\s*(?:mb|gb|kb)\b|size|node_modules/i);
    const statusSizeMatch = statusText.match(/(\d+(?:\.\d+)?)\s*(mb|gb|kb)\b/i);

    if (statusSizeMatch) {
      const actualRaw = Number(statusSizeMatch[1]);
      const actualUnit = statusSizeMatch[2].toUpperCase();
      const actualMB =
        actualUnit === "GB" ? actualRaw * 1024 : actualUnit === "KB" ? actualRaw / 1024 : actualRaw;
      if (actualMB > limitMB) {
        checks.push({
          id: nextId(),
          category: "Repo / File Size",
          extractedRule: ruleClause || `Repository/submission size must not exceed ${rawLimit} ${unit}.`,
          currentReality: snippet || `Current size is ${actualRaw} ${actualUnit}.`,
          status: "VIOLATED",
          severity: "HIGH",
          expectedHighlight: `Max ${rawLimit} ${unit}`,
          violatedValue: `${actualRaw} ${actualUnit}`,
          whyItTraps:
            "Automated submission scripts reject oversized repos outright — committed node_modules, .next, or raw media assets silently bloat git history.",
        });
      } else {
        checks.push({
          id: nextId(),
          category: "Repo / File Size",
          extractedRule: ruleClause || `Maximum ${rawLimit} ${unit}.`,
          currentReality: snippet || `Current size is ${actualRaw} ${actualUnit} (within limit).`,
          status: "PASSED",
          severity: "LOW",
          expectedHighlight: `Max ${rawLimit} ${unit}`,
          violatedValue: `${actualRaw} ${actualUnit}`,
          whyItTraps:
            "Unignored build artifacts or dataset files frequently push repos past strict size thresholds.",
        });
      }
    } else {
      checks.push({
        id: nextId(),
        category: "Repo / File Size",
        extractedRule: ruleClause || `Maximum ${rawLimit} ${unit}.`,
        currentReality: "Current repository or bundle size was not reported.",
        status: "MISSING / UNVERIFIED",
        severity: "MEDIUM",
        whyItTraps:
          "Students rarely check total repo size after committing screenshots, videos, or dependencies.",
      });
    }
  }

  // 3. REPO VISIBILITY (PUBLIC VS PRIVATE)
  if (/\bpublic\b.*\b(?:github|git|repo(?:sitory)?)\b|\b(?:github|git|repo(?:sitory)?)\b.*\bpublic\b/i.test(rulesLower)) {
    const ruleClause = markClauses(clauses, /public.*(?:github|repo)|(?:github|repo).*public/i);
    const snippet = findStatusSnippet(statusText, /\b(?:public|private|github|repo(?:sitory)?)\b/i);
    if (/\bprivate\b/i.test(snippet || statusLower) && !/\bpublic\b/i.test(snippet)) {
      checks.push({
        id: nextId(),
        category: "Repository Visibility",
        extractedRule: ruleClause || "Code must be hosted in a public GitHub repository.",
        currentReality: snippet || "Repository is currently marked Private.",
        status: "VIOLATED",
        severity: "HIGH",
        expectedHighlight: "Public Repo",
        violatedValue: "Private Repo",
        whyItTraps:
          "Automated crawlers and judges receive a 404 on private repos at judging cutoff and immediately disqualify the entry.",
      });
    } else if (/\bpublic\b/i.test(snippet || statusLower)) {
      checks.push({
        id: nextId(),
        category: "Repository Visibility",
        extractedRule: ruleClause || "Public GitHub repository required.",
        currentReality: snippet || "Repository is confirmed Public.",
        status: "PASSED",
        severity: "LOW",
        expectedHighlight: "Public Repo",
        violatedValue: "Public Repo",
        whyItTraps: "Private repos return 404 to automated evaluation bots.",
      });
    } else {
      checks.push({
        id: nextId(),
        category: "Repository Visibility",
        extractedRule: ruleClause || "Public GitHub repository required.",
        currentReality: "Repository visibility (Public vs Private) is not confirmed.",
        status: "MISSING / UNVERIFIED",
        severity: "HIGH",
        whyItTraps: "Leaving a repo private during final submission results in instant 404 disqualification.",
      });
    }
  }

  // 4. REPO FRESHNESS / CREATED AFTER KICKOFF
  if (/created\s+after\b.*\b(?:kickoff|start|hackathon|launch)/i.test(rulesLower)) {
    const ruleClause = markClauses(clauses, /created\s+after|kickoff|pre-existing/i);
    const snippet = findStatusSnippet(statusText, /timestamp|created|kickoff|pre-existing|fresh/i);
    if (/\b(?:before|pre-existing|old repo|last month|earlier)\b/i.test(snippet) && !/haven't|not/i.test(snippet)) {
      checks.push({
        id: nextId(),
        category: "Repo Freshness",
        extractedRule: ruleClause || "Repository must be created after hackathon kickoff.",
        currentReality: snippet,
        status: "VIOLATED",
        severity: "HIGH",
        whyItTraps:
          "GitHub API checks `created_at` timestamps; reusing a boilerplate repo created before kickoff triggers plagiarism/pre-built flags.",
      });
    } else if (/\bcreated\s+after\b|\bfresh\s+repo\b|\bverified.*timestamp\b/i.test(snippet)) {
      checks.push({
        id: nextId(),
        category: "Repo Freshness",
        extractedRule: ruleClause || "Repository must be created after hackathon kickoff.",
        currentReality: snippet,
        status: "PASSED",
        severity: "LOW",
        whyItTraps: "Pre-existing repositories fail automated timestamp verification.",
      });
    } else {
      checks.push({
        id: nextId(),
        category: "Repo Freshness",
        extractedRule: ruleClause || "Repository must be created after hackathon kickoff.",
        currentReality: snippet || "Repo creation timestamp relative to kickoff has not been verified.",
        status: "MISSING / UNVERIFIED",
        severity: "MEDIUM",
        whyItTraps:
          "Teams that initialize a repo early for setup get flagged when judges inspect GitHub `created_at` metadata.",
      });
    }
  }

  // 5. DEMO VIDEO DURATION & HOSTING RULES
  const videoRuleClause = markClauses(clauses, /\b(?:demo\s*video|video|youtube|loom|google\s*drive|dropbox)\b/i);
  if (videoRuleClause || /\b(?:demo\s*video|youtube|loom)\b/i.test(rulesLower)) {
    const durationMatch = rulesText.match(
      /(?:max(?:imum)?|up\s*to|under|<=|≤)?\s*(\d+(?:\.\d+)?)\s*[-\s]?(?:min|mins|minute|minutes)\s*(?:max(?:imum)?)?\s*(?:demo\s*)?video/i
    ) || rulesText.match(/(?:demo\s*)?video.*?(?:max(?:imum)?|under|<=|≤)\s*(\d+(?:\.\d+)?)\s*[-\s]?(?:min|mins|minute|minutes)/i);

    const videoSnippet = findStatusSnippet(statusText, /video|walkthrough|youtube|loom|drive|dropbox|\d+m\s*\d*s/i);

    if (durationMatch) {
      const maxMins = Number(durationMatch[1]);
      const maxSecs = Math.round(maxMins * 60);
      const actualDuration = parseDurationToSeconds(videoSnippet || statusText);
      if (actualDuration && actualDuration.seconds > maxSecs) {
        checks.push({
          id: nextId(),
          category: "Demo Video Length",
          extractedRule: `Maximum ${maxMins}-minute demo video.`,
          currentReality: videoSnippet || `Video duration is ${actualDuration.label}.`,
          status: "VIOLATED",
          severity: "HIGH",
          expectedHighlight: `Max ${maxMins}m`,
          violatedValue: actualDuration.label,
          whyItTraps:
            "Evaluators stop watching at the cutoff or disqualify submissions whose runtime exceeds the strict cap.",
        });
      } else if (actualDuration) {
        checks.push({
          id: nextId(),
          category: "Demo Video Length",
          extractedRule: `Maximum ${maxMins}-minute demo video.`,
          currentReality: videoSnippet || `Video duration ${actualDuration.label} is within ${maxMins}m cap.`,
          status: "PASSED",
          severity: "LOW",
          expectedHighlight: `Max ${maxMins}m`,
          violatedValue: actualDuration.label,
          whyItTraps: "Longer walkthroughs get cut off before reaching core product features.",
        });
      } else {
        checks.push({
          id: nextId(),
          category: "Demo Video Length",
          extractedRule: `Maximum ${maxMins}-minute demo video.`,
          currentReality: "Demo video duration is not specified in your status.",
          status: "MISSING / UNVERIFIED",
          severity: "MEDIUM",
          whyItTraps: "Unchecked screen recordings easily drift past the 3-minute limit.",
        });
      }
    }

    // Hosting platform check (YouTube/Loom vs Google Drive/Dropbox)
    const prohibitsDrive =
      /(?:no|prohibited|not\s*allowed|reject|banned).*?(?:google\s*drive|drive|dropbox)|(?:google\s*drive|dropbox).*?(?:prohibited|not\s*allowed|not\s*evaluated)/i.test(
        rulesLower
      );
    const requiresYtLoom = /\b(?:youtube|loom)\b/i.test(rulesLower);
    const requiresUnlisted = /\bunlisted\b/i.test(rulesLower);

    if (prohibitsDrive || requiresYtLoom) {
      const usesDrive = /\b(?:google\s*drive|drive\.google|dropbox)\b/i.test(videoSnippet || statusLower);
      const usesYtLoom = /\b(?:youtube|youtu\.be|loom)\b/i.test(videoSnippet || statusLower);
      const hasUnlisted = /\bunlisted\b/i.test(videoSnippet || statusLower);

      if (usesDrive && prohibitsDrive) {
        checks.push({
          id: nextId(),
          category: "Video Hosting & Access",
          extractedRule: videoRuleClause || "Must use unlisted YouTube/Loom; Google Drive links are prohibited.",
          currentReality: videoSnippet || "Video is currently hosted on Google Drive.",
          status: "VIOLATED",
          severity: "HIGH",
          expectedHighlight: "Unlisted YouTube / Loom",
          violatedValue: "Google Drive",
          whyItTraps:
            "Judging portals block Google Drive links due to permission walls, quota limits, and slow buffering — resulting in zero score.",
        });
      } else if (usesYtLoom && (!requiresUnlisted || hasUnlisted)) {
        checks.push({
          id: nextId(),
          category: "Video Hosting & Access",
          extractedRule: videoRuleClause || "Unlisted YouTube or Loom video required.",
          currentReality: videoSnippet,
          status: "PASSED",
          severity: "LOW",
          whyItTraps: "Wrong video hosting or Private (instead of Unlisted) visibility blocks judges.",
        });
      } else {
        checks.push({
          id: nextId(),
          category: "Video Hosting & Access",
          extractedRule: videoRuleClause || "Unlisted YouTube or Loom video required.",
          currentReality: videoSnippet || "Unlisted YouTube/Loom link is not yet confirmed.",
          status: "MISSING / UNVERIFIED",
          severity: "MEDIUM",
          whyItTraps: "Setting a YouTube video to Private instead of Unlisted locks out every evaluator.",
        });
      }
    }
  }

  // 6. MANDATORY README.md
  if (/\breadme(?:\.md)?\b/i.test(rulesLower)) {
    const ruleClause = markClauses(clauses, /readme/i);
    const snippet = findStatusSnippet(statusText, /readme|setup\s*steps|documentation/i);
    if (snippet && NEGATION_PATTERN.test(snippet)) {
      checks.push({
        id: nextId(),
        category: "Mandatory README.md",
        extractedRule: ruleClause || "Repository root must include README.md with setup steps.",
        currentReality: snippet,
        status: "VIOLATED",
        severity: "MEDIUM",
        whyItTraps: "Reviewers skip projects that cannot be run locally due to missing setup docs.",
      });
    } else if (snippet) {
      checks.push({
        id: nextId(),
        category: "Mandatory README.md",
        extractedRule: ruleClause || "Repository root must include README.md with setup steps.",
        currentReality: snippet,
        status: "PASSED",
        severity: "LOW",
        whyItTraps: "Missing setup instructions cost architecture and reproducibility points.",
      });
    } else {
      checks.push({
        id: nextId(),
        category: "Mandatory README.md",
        extractedRule: ruleClause || "Repository root must include README.md with setup steps.",
        currentReality: "No mention of README.md or local setup steps in your current status.",
        status: "MISSING / UNVERIFIED",
        severity: "MEDIUM",
        whyItTraps:
          "Teams rush UI polish and forget to document `.env` / setup commands in README.md before freeze.",
      });
    }
  }

  // 7. ATTENDANCE PERCENTAGE
  const attendanceMatch = rulesText.match(/(?:min(?:imum)?|at\s*least|>=|≥)\s*(\d+(?:\.\d+)?)\s*%\s*(?:overall\s*)?attendance/i) ||
    rulesText.match(/attendance.*?(?:min(?:imum)?|at\s*least|>=|≥)\s*(\d+(?:\.\d+)?)\s*%/i);
  if (attendanceMatch) {
    const minAtt = Number(attendanceMatch[1]);
    const ruleClause = markClauses(clauses, /attendance/i);
    const snippet = findStatusSnippet(statusText, /attendance/i);
    const actualAttMatch = (snippet || statusText).match(/(\d+(?:\.\d+)?)\s*%\s*(?:attendance)?/i);

    if (actualAttMatch && snippet) {
      const actualAtt = Number(actualAttMatch[1]);
      if (actualAtt < minAtt) {
        checks.push({
          id: nextId(),
          category: "Attendance Eligibility",
          extractedRule: ruleClause || `Minimum ${minAtt}% attendance required.`,
          currentReality: snippet,
          status: "VIOLATED",
          severity: "HIGH",
          whyItTraps:
            "University ERP systems automatically detain students below the attendance cutoff from appearing in external viva.",
        });
      } else {
        const isBorderline = actualAtt - minAtt <= 1.5;
        checks.push({
          id: nextId(),
          category: "Attendance Eligibility",
          extractedRule: ruleClause || `Minimum ${minAtt}% attendance required.`,
          currentReality: isBorderline
            ? `${snippet} (slim +${(actualAtt - minAtt).toFixed(1)}% buffer above ${minAtt}% floor)`
            : snippet,
          status: "PASSED",
          severity: isBorderline ? "MEDIUM" : "LOW",
          borderline: isBorderline,
          whyItTraps:
            "Even a 1% ERP recalculation or missed final lab can drop borderline attendance below the debarment floor.",
        });
      }
    } else {
      checks.push({
        id: nextId(),
        category: "Attendance Eligibility",
        extractedRule: ruleClause || `Minimum ${minAtt}% attendance required.`,
        currentReality: "Current attendance percentage was not provided.",
        status: "MISSING / UNVERIFIED",
        severity: "HIGH",
        whyItTraps: "Unchecked ERP attendance discrepancies often surface only on hall-ticket freeze day.",
      });
    }
  }

  // 8. PLAGIARISM / TURNITIN THRESHOLD
  const plagMatch =
    rulesText.match(/(?:plagiarism|similarity).*?(?:strictly\s*)?(?:<|<=|≤|under|below|max(?:imum)?)\s*(\d+(?:\.\d+)?)\s*%/i) ||
    rulesText.match(/(?:<|<=|≤|under|below|max(?:imum)?)\s*(\d+(?:\.\d+)?)\s*%.*?(?:plagiarism|similarity)/i);
  if (plagMatch) {
    const maxPlag = Number(plagMatch[1]);
    const strictLess = /<|under|below|strictly/i.test(plagMatch[0]);
    const ruleClause = markClauses(clauses, /plagiarism|similarity|turnitin/i);
    const snippet = findStatusSnippet(statusText, /plagiarism|similarity|turnitin/i);
    const actualPlagMatch = (snippet || statusText).match(/(\d+(?:\.\d+)?)\s*%/);

    if (actualPlagMatch && snippet) {
      const actualPlag = Number(actualPlagMatch[1]);
      const violated = strictLess ? actualPlag >= maxPlag : actualPlag > maxPlag;
      const isBorderline = !violated && (maxPlag - actualPlag <= 1.0 || /borderline/i.test(snippet));

      if (violated) {
        checks.push({
          id: nextId(),
          category: "Plagiarism Threshold",
          extractedRule: ruleClause || `Plagiarism must be ${strictLess ? "<" : "<="} ${maxPlag}%.`,
          currentReality: snippet,
          status: "VIOLATED",
          severity: "HIGH",
          expectedHighlight: `${strictLess ? "<" : "≤"} ${maxPlag}%`,
          violatedValue: `${actualPlag}%`,
          whyItTraps:
            "Exam cells reject bound reports outright if Turnitin crosses the cutoff — forcing reprinting and missed deadlines.",
        });
      } else if (isBorderline) {
        checks.push({
          id: nextId(),
          category: "Plagiarism Threshold",
          extractedRule: ruleClause || `Plagiarism must be ${strictLess ? "<" : "<="} ${maxPlag}%.`,
          currentReality: `${snippet} — within ${(maxPlag - actualPlag).toFixed(1)}% of cutoff.`,
          status: "MISSING / UNVERIFIED",
          severity: "MEDIUM",
          borderline: true,
          expectedHighlight: `${strictLess ? "<" : "≤"} ${maxPlag}%`,
          violatedValue: `${actualPlag}% (Borderline)`,
          whyItTraps:
            "Turnitin indexes new papers daily; a 14.5% draft frequently jumps over 15% when bibliography/filter settings differ on the official run.",
        });
      } else {
        checks.push({
          id: nextId(),
          category: "Plagiarism Threshold",
          extractedRule: ruleClause || `Plagiarism must be ${strictLess ? "<" : "<="} ${maxPlag}%.`,
          currentReality: snippet,
          status: "PASSED",
          severity: "LOW",
          whyItTraps: "Late Turnitin runs without bibliography exclusion often spike similarity scores.",
        });
      }
    } else {
      checks.push({
        id: nextId(),
        category: "Plagiarism Threshold",
        extractedRule: ruleClause || `Turnitin similarity must be < ${maxPlag}%.`,
        currentReality: "Turnitin similarity percentage has not been reported.",
        status: "MISSING / UNVERIFIED",
        severity: "HIGH",
        whyItTraps: "Submitting without an official Turnitin receipt blocks department clearance.",
      });
    }
  }

  // 9. GUIDE / FACULTY SIGNATURE
  if (/\bsignature\b|\bsigned\b/i.test(rulesLower)) {
    const ruleClause = markClauses(clauses, /signature|signed|certificate\s*page/i);
    const snippet = findStatusSnippet(statusText, /sign|signature|signed|certificate\s*page|guide/i);
    if (snippet && (NEGATION_PATTERN.test(snippet) || /\bunsigned\b/i.test(snippet))) {
      checks.push({
        id: nextId(),
        category: "Guide Signature",
        extractedRule: ruleClause || "Mandatory faculty guide signature on certificate page prior to binding.",
        currentReality: snippet,
        status: "MISSING / UNVERIFIED",
        severity: "HIGH",
        whyItTraps:
          "Binding before getting the guide's wet signature wastes printing cost — exam offices reject unsigned certificates at the counter.",
      });
    } else if (snippet && /\bsigned\b|\bsignature\b/i.test(snippet)) {
      checks.push({
        id: nextId(),
        category: "Guide Signature",
        extractedRule: ruleClause || "Guide signature required on certificate page.",
        currentReality: snippet,
        status: "PASSED",
        severity: "LOW",
        whyItTraps: "Faculty unavailability on submission day is a classic last-hour blocker.",
      });
    } else {
      checks.push({
        id: nextId(),
        category: "Guide Signature",
        extractedRule: ruleClause || "Guide signature required on certificate page.",
        currentReality: "Guide signature status was not mentioned.",
        status: "MISSING / UNVERIFIED",
        severity: "HIGH",
        whyItTraps: "Unsigned certificate pages are rejected at final submission counters.",
      });
    }
  }

  // 10. SPIRAL-BOUND HARDCOPY + PDF UPLOAD + DEADLINE
  if (/\bspiral[-\s]?bound\b|\bhardcopy\b|\bhard\s*copy\b/i.test(rulesLower)) {
    const ruleClause = markClauses(clauses, /spiral|hardcopy|hard\s*copy|pdf|deadline|before\s+\d/i);
    const spiralSnippet = findStatusSnippet(statusText, /spiral|hardcopy|hard\s*copy|printed|binding/i);
    if (!spiralSnippet || NEGATION_PATTERN.test(spiralSnippet)) {
      checks.push({
        id: nextId(),
        category: "Spiral-Bound Hardcopy",
        extractedRule: ruleClause || "Hardcopy spiral-bound report must be submitted before deadline.",
        currentReality: spiralSnippet || "Hardcopy spiral binding status is unconfirmed.",
        status: "MISSING / UNVERIFIED",
        severity: "HIGH",
        whyItTraps:
          "Campus print shops backlog 2 hours before the 5:00 PM cutoff, and binding cannot be done until the certificate page is signed.",
      });
    } else {
      checks.push({
        id: nextId(),
        category: "Spiral-Bound Hardcopy",
        extractedRule: ruleClause || "Hardcopy spiral-bound report required.",
        currentReality: spiralSnippet,
        status: "PASSED",
        severity: "LOW",
        whyItTraps: "Submitting only the PDF when dual hardcopy+PDF is mandated marks the submission incomplete.",
      });
    }
  }

  if (/\bpdf\b/i.test(rulesLower)) {
    markClauses(clauses, /\bpdf\b/i);
    const pdfSnippet = findStatusSnippet(statusText, /\bpdf\b|portal|upload/i);
    const requiresUpload = /\bupload\b/i.test(rulesLower);
    const deadlineMatch = rulesText.match(/(?:before|by)\s+(\d{1,2}(?::\d{2})?\s*(?:am|pm)?\s*(?:on\s+)?[A-Za-z]+\s+\d{1,2})/i);
    const deadlineLabel = deadlineMatch ? deadlineMatch[1] : "deadline";

    if (pdfSnippet && /\buploaded\b|\bsubmitted\b/i.test(pdfSnippet) && !NEGATION_PATTERN.test(pdfSnippet)) {
      checks.push({
        id: nextId(),
        category: "PDF Portal Upload",
        extractedRule: `PDF upload required before ${deadlineLabel}.`,
        currentReality: pdfSnippet,
        status: "PASSED",
        severity: "LOW",
        whyItTraps: "Having a local PDF ready is not enough if the exam portal upload is missed.",
      });
    } else if (pdfSnippet && /\bready\b|\bexported\b|\bdone\b/i.test(pdfSnippet) && requiresUpload) {
      checks.push({
        id: nextId(),
        category: "PDF Portal Upload",
        extractedRule: `Online PDF upload required before ${deadlineLabel}.`,
        currentReality: `${pdfSnippet} — PDF file is ready, but portal upload before ${deadlineLabel} is not yet confirmed.`,
        status: "MISSING / UNVERIFIED",
        severity: "MEDIUM",
        whyItTraps:
          "Students keep the exported PDF locally and miss the 5:00 PM portal lock due to last-minute traffic.",
      });
    } else if (!pdfSnippet || NEGATION_PATTERN.test(pdfSnippet)) {
      checks.push({
        id: nextId(),
        category: "PDF Portal Upload",
        extractedRule: `Online PDF upload required before ${deadlineLabel}.`,
        currentReality: pdfSnippet || "PDF readiness / upload status not confirmed.",
        status: "MISSING / UNVERIFIED",
        severity: "MEDIUM",
        whyItTraps: "Portal uploads lock automatically at the exact minute of the deadline.",
      });
    }
  }

  // 11. IEEE / FORMATTING STANDARD
  if (/\bieee\b/i.test(rulesLower)) {
    const ruleClause = markClauses(clauses, /\bieee\b|format/i);
    const snippet = findStatusSnippet(statusText, /\bieee\b|format/i);
    if (snippet && !NEGATION_PATTERN.test(snippet)) {
      checks.push({
        id: nextId(),
        category: "Formatting Standard",
        extractedRule: ruleClause || "Report must strictly follow IEEE two-column formatting template.",
        currentReality: snippet,
        status: "PASSED",
        severity: "LOW",
        whyItTraps: "Non-standard margins or single-column layouts trigger format rejection during screening.",
      });
    } else {
      checks.push({
        id: nextId(),
        category: "Formatting Standard",
        extractedRule: ruleClause || "IEEE two-column formatting template required.",
        currentReality: snippet || "IEEE formatting compliance not confirmed.",
        status: snippet && NEGATION_PATTERN.test(snippet) ? "VIOLATED" : "MISSING / UNVERIFIED",
        severity: "MEDIUM",
        whyItTraps: "Wrong template formatting leads to instant clerical return at submission.",
      });
    }
  }

  // 12. CGPA / GPA REQUIREMENT
  const cgpaRuleMatch = rulesText.match(/(?:cgpa|gpa)\s*(?:>=|≥|of\s*at\s*least|at\s*least|min(?:imum)?)\s*(\d+(?:\.\d+)?)/i) ||
    rulesText.match(/(?:min(?:imum)?|>=|≥)\s*(\d+(?:\.\d+)?)\s*(?:cgpa|gpa)/i);
  if (cgpaRuleMatch) {
    const minCgpa = Number(cgpaRuleMatch[1]);
    const ruleClause = markClauses(clauses, /\bcgpa\b|\bgpa\b/i);
    const snippet = findStatusSnippet(statusText, /\bcgpa\b|\bgpa\b/i);
    const actualMatch = (snippet || statusText).match(/(?:cgpa|gpa)\s*(?:is|of|:|=)?\s*(\d+(?:\.\d+)?)|(\d+(?:\.\d+)?)\s*(?:cgpa|gpa)/i);
    const actualVal = actualMatch ? Number(actualMatch[1] ?? actualMatch[2]) : NaN;

    if (!Number.isNaN(actualVal)) {
      if (actualVal < minCgpa) {
        checks.push({
          id: nextId(),
          category: "Academic Merit (CGPA)",
          extractedRule: ruleClause || `Minimum CGPA >= ${minCgpa}.`,
          currentReality: snippet || `CGPA is ${actualVal}.`,
          status: "VIOLATED",
          severity: "HIGH",
          whyItTraps: "Scholarship portals filter out applicants below the exact decimal CGPA threshold.",
        });
      } else {
        checks.push({
          id: nextId(),
          category: "Academic Merit (CGPA)",
          extractedRule: ruleClause || `Minimum CGPA >= ${minCgpa}.`,
          currentReality: snippet || `CGPA ${actualVal} meets >= ${minCgpa} requirement.`,
          status: "PASSED",
          severity: "LOW",
          whyItTraps: "Provisional vs declared CGPA mismatches can invalidate merit claims.",
        });
      }
    } else {
      checks.push({
        id: nextId(),
        category: "Academic Merit (CGPA)",
        extractedRule: ruleClause || `Minimum CGPA >= ${minCgpa}.`,
        currentReality: "CGPA value not provided in your current status.",
        status: "MISSING / UNVERIFIED",
        severity: "HIGH",
        whyItTraps: "Unverified CGPA risks rejection during transcript verification.",
      });
    }
  }

  // 13. INCOME CEILING & CERTIFICATE DATE
  const incomeRuleMatch = rulesText.match(
    /(?:income).*?(?:<|<=|≤|under|below|less\s*than|not\s*exceed)\s*(?:₹|\brs\.?|\binr\b|\$)?\s*([\d,]+(?:\.\d+)?)\s*(l|lac|lakh|lakhs|cr|crore|k)?\b/i
  );
  if (incomeRuleMatch) {
    const maxIncome = parseMoneyAmount(incomeRuleMatch[1], incomeRuleMatch[2]);
    const strictLess = /<|under|below|less\s*than/i.test(incomeRuleMatch[0]);
    const ruleClause = markClauses(clauses, /\bincome\b|tehsildar|certificate/i);
    const snippet = findStatusSnippet(statusText, /\bincome\b|₹|\brs\.?|\blakh\b|tehsildar/i);

    const statusIncomeMatch = (snippet || statusText).match(
      /(?:income(?:\s*is)?|₹|\brs\.?|\binr\b)\s*(?:is|of|:)?\s*(?:₹|\brs\.?|\binr\b)?\s*([\d,]+(?:\.\d+)?)\s*(l|lac|lakh|lakhs|cr|crore|k)?\b/i
    );
    if (statusIncomeMatch) {
      const actualIncome = parseMoneyAmount(statusIncomeMatch[1], statusIncomeMatch[2]);
      const violated = strictLess ? actualIncome >= maxIncome : actualIncome > maxIncome;
      if (violated) {
        checks.push({
          id: nextId(),
          category: "Family Income Ceiling",
          extractedRule: ruleClause || `Annual family income must be < ${formatINR(maxIncome)}.`,
          currentReality: snippet || `Reported income ${formatINR(actualIncome)} exceeds limit.`,
          status: "VIOLATED",
          severity: "HIGH",
          whyItTraps: "Income limits are strict statutory cutoffs with zero rounding leeway.",
        });
      } else {
        checks.push({
          id: nextId(),
          category: "Family Income Ceiling",
          extractedRule: ruleClause || `Annual family income must be < ${formatINR(maxIncome)}.`,
          currentReality: snippet || `Reported income ${formatINR(actualIncome)} is below ${formatINR(maxIncome)}.`,
          status: "PASSED",
          severity: "LOW",
          whyItTraps: "Expired or mismatched income figures trigger scholarship clawbacks.",
        });
      }
    } else {
      checks.push({
        id: nextId(),
        category: "Family Income Ceiling",
        extractedRule: ruleClause || `Annual family income must be < ${formatINR(maxIncome)}.`,
        currentReality: "Annual family income amount was not stated.",
        status: "MISSING / UNVERIFIED",
        severity: "HIGH",
        whyItTraps: "Applications without verified income documentation are auto-rejected.",
      });
    }

    // Certificate issuance date check (e.g., issued after April 2026)
    const certDateRule = rulesText.match(/issued\s*(?:after|since|from|on\s*or\s*after)\s+([A-Za-z]+\s+\d{4})/i);
    if (certDateRule) {
      const minDate = parseMonthYear(certDateRule[1]);
      const certSnippet = findStatusSnippet(statusText, /certificate|tehsildar|issued/i);
      const actualDate = parseMonthYear(certSnippet || statusText);
      const requiresTehsildar = /tehsildar/i.test(rulesLower);
      const hasTehsildar = /tehsildar/i.test(certSnippet || statusLower);

      if (minDate && actualDate) {
        const minYM = minDate.year * 12 + minDate.month;
        const actYM = actualDate.year * 12 + actualDate.month;
        const afterOnly = /\bafter\b/i.test(certDateRule[0]) && !/on\s*or\s*after/i.test(certDateRule[0]);
        const dateInvalid = afterOnly ? actYM <= minYM : actYM < minYM;

        if (dateInvalid || (requiresTehsildar && !hasTehsildar)) {
          checks.push({
            id: nextId(),
            category: "Income Certificate Validity",
            extractedRule: `Valid ${requiresTehsildar ? "Tehsildar " : ""}income certificate issued after ${minDate.label}.`,
            currentReality: certSnippet || `Issued ${actualDate.label}.`,
            status: "VIOLATED",
            severity: "HIGH",
            whyItTraps:
              "Using previous financial-year certificates (issued in or before April) or non-Tehsildar affidavits is the #1 scholarship rejection trap.",
          });
        } else {
          checks.push({
            id: nextId(),
            category: "Income Certificate Validity",
            extractedRule: `Valid ${requiresTehsildar ? "Tehsildar " : ""}income certificate issued after ${minDate.label}.`,
            currentReality: certSnippet || `Valid certificate issued ${actualDate.label}.`,
            status: "PASSED",
            severity: "LOW",
            whyItTraps: "Previous-FY income certificates get rejected during Tehsil verification.",
          });
        }
      } else {
        checks.push({
          id: nextId(),
          category: "Income Certificate Validity",
          extractedRule: `Valid ${requiresTehsildar ? "Tehsildar " : ""}income certificate issued after ${certDateRule[1]}.`,
          currentReality: certSnippet || "Certificate issuing authority/date not confirmed.",
          status: "MISSING / UNVERIFIED",
          severity: "HIGH",
          whyItTraps: "Submitting an older certificate without checking the issuance month causes silent rejection.",
        });
      }
    }
  }

  // 14. ACTIVE BACKLOGS / ARREARS
  if (/\b(?:no\s*active\s*backlogs?|zero\s*(?:pending\s*)?(?:backlogs?|arrears?)|0\s*backlogs?)\b/i.test(rulesLower)) {
    const ruleClause = markClauses(clauses, /backlog|arrear/i);
    const snippet = findStatusSnippet(statusText, /backlog|arrear/i);
    const backlogMatch = (snippet || statusText).match(/(\d+)\s*(?:active\s*)?(?:backlogs?|arrears?)/i);

    if (backlogMatch) {
      const count = Number(backlogMatch[1]);
      if (count > 0) {
        checks.push({
          id: nextId(),
          category: "Active Backlogs",
          extractedRule: ruleClause || "No active backlogs / zero pending arrears allowed.",
          currentReality: snippet,
          status: "VIOLATED",
          severity: "HIGH",
          whyItTraps: "Even a single uncleared arrear paper disqualifies merit scholarship eligibility.",
        });
      } else {
        checks.push({
          id: nextId(),
          category: "Active Backlogs",
          extractedRule: ruleClause || "No active backlogs / zero pending arrears allowed.",
          currentReality: snippet,
          status: "PASSED",
          severity: "LOW",
          whyItTraps: "Pending re-evaluation arrears often count as active backlogs in ERP records.",
        });
      }
    } else if (snippet && /\b(?:no|none|zero|clear|clean)\b/i.test(snippet)) {
      checks.push({
        id: nextId(),
        category: "Active Backlogs",
        extractedRule: ruleClause || "No active backlogs allowed.",
        currentReality: snippet,
        status: "PASSED",
        severity: "LOW",
        whyItTraps: "Active arrears block merit-based disbursements.",
      });
    } else {
      checks.push({
        id: nextId(),
        category: "Active Backlogs",
        extractedRule: ruleClause || "No active backlogs allowed.",
        currentReality: "Backlog / arrear status was not explicitly confirmed.",
        status: "MISSING / UNVERIFIED",
        severity: "HIGH",
        whyItTraps: "Unverified ERP arrear flags halt scholarship approval.",
      });
    }
  }

  // 15. BANK ACCOUNT SEEDED WITH AADHAAR (DBT)
  if (/\baadhaar\b/i.test(rulesLower) && /\bbank\b|\baccount\b|\bdbt\b/i.test(rulesLower)) {
    const ruleClause = markClauses(clauses, /aadhaar|bank|dbt|npci/i);
    const snippet = findStatusSnippet(statusText, /aadhaar|bank|sbi|dbt|npci/i);
    if (snippet && NEGATION_PATTERN.test(snippet)) {
      checks.push({
        id: nextId(),
        category: "Aadhaar-Bank DBT Seeding",
        extractedRule: ruleClause || "Bank account must be actively seeded with Aadhaar.",
        currentReality: snippet,
        status: "VIOLATED",
        severity: "HIGH",
        whyItTraps: "NPCI rejects DBT payouts to unseeded accounts even after scholarship sanction.",
      });
    } else if (snippet && /\baadhaar\b/i.test(snippet) && /\bseed|link|npci|verified|active\b/i.test(snippet)) {
      checks.push({
        id: nextId(),
        category: "Aadhaar-Bank DBT Seeding",
        extractedRule: ruleClause || "Bank account must be actively seeded with Aadhaar.",
        currentReality: snippet,
        status: "PASSED",
        severity: "LOW",
        whyItTraps: "Linking Aadhaar at a branch is not the same as NPCI DBT mapping.",
      });
    } else {
      checks.push({
        id: nextId(),
        category: "Aadhaar-Bank DBT Seeding",
        extractedRule: ruleClause || "Bank account must be actively seeded with Aadhaar.",
        currentReality: snippet || "Aadhaar NPCI seeding status not confirmed.",
        status: "MISSING / UNVERIFIED",
        severity: "HIGH",
        whyItTraps: "Unseeded bank accounts cause silent DBT payout failures.",
      });
    }
  }

  // 15B. WORD / PAGE LIMITS
  const wordPageRuleMatch = rulesText.match(
    /(?:max(?:imum)?|up\s*to|no\s*more\s*than|<=|≤|<)\s*(\d[\d,]*)\s*(pages?|words?)\b/i
  ) || rulesText.match(
    /(?:min(?:imum)?|at\s*least|>=|≥)\s*(\d[\d,]*)\s*(pages?|words?)\b/i
  );
  if (wordPageRuleMatch) {
    const isMin = /(?:min(?:imum)?|at\s*least|>=|≥)/i.test(wordPageRuleMatch[0]);
    const limitVal = Number(wordPageRuleMatch[1].replace(/,/g, ""));
    const unitRaw = wordPageRuleMatch[2].toLowerCase().startsWith("page") ? "pages" : "words";
    const ruleClause = markClauses(clauses, new RegExp(`\\b${unitRaw.slice(0, 4)}`, "i"));
    const snippet = findStatusSnippet(statusText, new RegExp(`\\b${unitRaw.slice(0, 4)}`, "i"));
    const actualMatch = (snippet || statusText).match(
      new RegExp(`(\\d[\\d,]*)\\s*(?:${unitRaw.slice(0, 4)}s?)\\b`, "i")
    );

    if (actualMatch && snippet) {
      const actualVal = Number(actualMatch[1].replace(/,/g, ""));
      const violated = isMin ? actualVal < limitVal : actualVal > limitVal;
      if (violated) {
        checks.push({
          id: nextId(),
          category: unitRaw === "pages" ? "Page Limit" : "Word Limit",
          extractedRule: ruleClause || `${isMin ? "Minimum" : "Maximum"} ${limitVal} ${unitRaw} allowed.`,
          currentReality: snippet,
          status: "VIOLATED",
          severity: "HIGH",
          expectedHighlight: `${isMin ? "Min" : "Max"} ${limitVal} ${unitRaw}`,
          violatedValue: `${actualVal} ${unitRaw}`,
          whyItTraps: `Submissions exceeding or falling short of strict ${unitRaw} caps are truncated or rejected during automated screening.`,
        });
      } else {
        checks.push({
          id: nextId(),
          category: unitRaw === "pages" ? "Page Limit" : "Word Limit",
          extractedRule: ruleClause || `${isMin ? "Minimum" : "Maximum"} ${limitVal} ${unitRaw} allowed.`,
          currentReality: snippet,
          status: "PASSED",
          severity: "LOW",
          whyItTraps: `Length limits are checked automatically before content grading.`,
        });
      }
    } else {
      checks.push({
        id: nextId(),
        category: unitRaw === "pages" ? "Page Limit" : "Word Limit",
        extractedRule: ruleClause || `${isMin ? "Minimum" : "Maximum"} ${limitVal} ${unitRaw} allowed.`,
        currentReality: `Exact ${unitRaw} count was not confirmed in your status.`,
        status: "MISSING / UNVERIFIED",
        severity: "MEDIUM",
        whyItTraps: `Unchecked document length can violate formatting rules.`,
      });
    }
  }

  // 16. SMART FALLBACK CLAUSE SCANNER (handles custom rules not covered above)
  const requirementSignal =
    /\b(must|require|required|mandatory|minimum|maximum|max|min|submit|upload|only|no\s+\w+|prohibited|within|before|after|valid|eligible|format|ensure|at\s+least|not\s+exceed|<=|>=|<|>)\b/i;

  for (const clause of clauses) {
    if (clause.matchedBySpecialized) continue;
    if (clause.text.length < 22) continue;
    if (!requirementSignal.test(clause.lower)) continue;
    // Skip pure header lines
    if (/^[A-Z0-9\s\-&()]+:\s*$/.test(clause.text)) continue;

    const tokens = clause.lower
      .replace(/[^a-z0-9.\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length >= 4 && !STOPWORDS.has(w));

    const uniqueKeywords = Array.from(new Set(tokens)).slice(0, 6);
    if (uniqueKeywords.length === 0) continue;

    const matchedKeywords = uniqueKeywords.filter((kw) => statusLower.includes(kw));
    const keywordRegex = new RegExp(
      uniqueKeywords.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|"),
      "i"
    );
    const snippet = findStatusSnippet(statusText, keywordRegex);

    const coverage = matchedKeywords.length / uniqueKeywords.length;
    if (coverage >= 0.4 && snippet) {
      if (NEGATION_PATTERN.test(snippet)) {
        checks.push({
          id: nextId(),
          category: "Custom Rule Clause",
          extractedRule: clause.text,
          currentReality: snippet,
          status: "VIOLATED",
          severity: "HIGH",
          whyItTraps:
            "Your status explicitly indicates a blocker or missing action on a mandatory notice clause.",
        });
      } else if (POSITIVE_PATTERN.test(snippet) || coverage >= 0.55) {
        checks.push({
          id: nextId(),
          category: "Custom Rule Clause",
          extractedRule: clause.text,
          currentReality: snippet,
          status: "PASSED",
          severity: "LOW",
          whyItTraps: "Overlooking specific clause wording leads to avoidable eligibility holds.",
        });
      } else {
        checks.push({
          id: nextId(),
          category: "Custom Rule Clause",
          extractedRule: clause.text,
          currentReality: snippet,
          status: "MISSING / UNVERIFIED",
          severity: "MEDIUM",
          whyItTraps: "Partial mention in your status does not confirm full compliance with this requirement.",
        });
      }
    } else {
      checks.push({
        id: nextId(),
        category: "Custom Rule Clause",
        extractedRule: clause.text,
        currentReality: "Requirement not explicitly addressed in your current status.",
        status: "MISSING / UNVERIFIED",
        severity: "MEDIUM",
        whyItTraps:
          "Unaddressed notice clauses are common silent traps because reviewers check every mandatory line item.",
      });
    }
  }

  // Fallback if user entered very brief custom text that matched nothing
  if (checks.length === 0 && rulesText.length > 0) {
    checks.push({
      id: nextId(),
      category: "General Compliance Check",
      extractedRule: rulesText.slice(0, 220),
      currentReality: statusText
        ? statusText.slice(0, 220)
        : "No progress/status details were provided.",
      status: "MISSING / UNVERIFIED",
      severity: "MEDIUM",
      whyItTraps:
        "Rules without explicit quantitative or itemized confirmation require manual line-by-line verification before submitting.",
    });
  }

  // Sort checks: VIOLATED -> MISSING / UNVERIFIED -> PASSED, then HIGH -> MEDIUM -> LOW
  checks.sort((a, b) => {
    const sDiff = statusRank(a.status) - statusRank(b.status);
    if (sDiff !== 0) return sDiff;
    return severityRank(a.severity) - severityRank(b.severity);
  });

  // Build Fix Plan Checklist for every non-passing or borderline item
  const checklist: ChecklistTask[] = [];
  for (const chk of checks) {
    if (chk.status === "PASSED" && !chk.borderline) continue;

    let title = `Resolve ${chk.category}`;
    let actionStep = `Address "${chk.extractedRule}" — currently: ${chk.currentReality}`;

    if (chk.category === "Team Size Cap" && chk.status === "VIOLATED") {
      title = "Trim team roster to max allowed members";
      actionStep = "Remove extra member or move mentor outside the counted Devfolio/portal team roster.";
    } else if (chk.category === "Repo / File Size" && chk.status === "VIOLATED") {
      title = "Strip node_modules & large binaries from repo";
      actionStep = "Add node_modules, .next, and media to .gitignore, rewrite history if needed, and bring repo under size limit.";
    } else if (chk.category === "Repository Visibility" && chk.status !== "PASSED") {
      title = "Switch GitHub repository visibility to Public";
      actionStep = "Go to GitHub Settings → Danger Zone → Change repository visibility to Public before submission.";
    } else if (chk.category === "Video Hosting & Access" && chk.status === "VIOLATED") {
      title = "Re-upload demo video as Unlisted YouTube or Loom";
      actionStep = "Replace the prohibited Google Drive link with an Unlisted YouTube or Loom URL.";
    } else if (chk.category === "Demo Video Length" && chk.status === "VIOLATED") {
      title = "Trim demo video under maximum duration";
      actionStep = "Edit walkthrough to remove pauses/intros so runtime stays strictly within the allowed minute cap.";
    } else if (chk.category === "Mandatory README.md") {
      title = "Add root README.md with setup instructions";
      actionStep = "Commit README.md containing local run commands, env vars, and architecture summary.";
    } else if (chk.category === "Repo Freshness") {
      title = "Verify GitHub repo created_at timestamp";
      actionStep = "Confirm repository creation date is strictly after the official kickoff timestamp.";
    } else if (chk.category === "Guide Signature") {
      title = "Obtain Faculty Guide signature on certificate page";
      actionStep = "Get physical or verified digital signature from your Faculty Guide BEFORE printing/binding.";
    } else if (chk.category === "Spiral-Bound Hardcopy") {
      title = "Print & spiral-bind final signed report";
      actionStep = "Print the complete report with the signed certificate page and finish spiral binding.";
    } else if (chk.category === "Plagiarism Threshold" && chk.borderline) {
      title = "Run final Turnitin check with margin below 15%";
      actionStep = "Paraphrase high-overlap sections to push similarity comfortably below 13% before final upload.";
    } else if (chk.category === "PDF Portal Upload") {
      title = "Upload final PDF on Exam Portal before deadline";
      actionStep = "Complete the online PDF upload early and download the submission acknowledgment receipt.";
    } else if (chk.category === "Attendance Eligibility" && chk.borderline) {
      title = "Maintain attendance buffer above 75%";
      actionStep = "Attend all remaining lab/seminar sessions and screenshot your ERP attendance record.";
    }

    checklist.push({
      id: `task-${chk.id}`,
      title,
      actionStep,
      severity: chk.severity,
      completed: false,
      relatedCheckId: chk.id,
    });
  }

  checklist.sort((a, b) => severityRank(a.severity) - severityRank(b.severity));

  // Verdict & Score calculation
  const violatedCount = checks.filter((c) => c.status === "VIOLATED").length;
  const missingCount = checks.filter((c) => c.status === "MISSING / UNVERIFIED").length;
  const passedCount = checks.filter((c) => c.status === "PASSED").length;

  let verdict: Verdict = "SAFE TO SUBMIT";
  if (violatedCount > 0) {
    verdict = "DISQUALIFICATION TRAP";
  } else if (missingCount > 0 || checks.some((c) => c.borderline)) {
    verdict = "AT RISK";
  }

  const totalScoreWeight = checks.reduce((sum, c) => {
    if (c.status === "PASSED") return sum + (c.borderline ? 0.85 : 1);
    if (c.status === "MISSING / UNVERIFIED") return sum + (c.severity === "HIGH" ? 0.2 : 0.4);
    return sum;
  }, 0);

  const complianceScore =
    checks.length > 0 ? Math.max(0, Math.min(100, Math.round((totalScoreWeight / checks.length) * 100))) : 100;

  const topIssue = checks.find((c) => c.status !== "PASSED") ?? checks[0];
  const biggestThreat =
    verdict === "SAFE TO SUBMIT"
      ? "All extracted fine-print constraints are verified and satisfied."
      : `${topIssue.category}: ${topIssue.currentReality}`;

  const executiveSummary =
    verdict === "DISQUALIFICATION TRAP"
      ? `Detected ${violatedCount} hard rule violation${violatedCount > 1 ? "s" : ""} and ${missingCount} unverified requirement${missingCount === 1 ? "" : "s"} across ${checks.length} checks. Submitting right now will trigger automatic rejection.`
      : verdict === "AT RISK"
        ? `No hard violations found, but ${missingCount} unverified or borderline item${missingCount === 1 ? "" : "s"} out of ${checks.length} checks could block final clearance if left unresolved.`
        : `All ${passedCount} extracted compliance constraints passed with zero hard blockers or borderline warnings.`;

  return {
    id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title: customTitle || deriveTitle(rulesText),
    timestamp: new Date().toISOString(),
    officialRules: rulesText,
    currentStatus: statusText,
    verdict,
    complianceScore,
    executiveSummary,
    biggestThreat,
    engine: "deterministic",
    checks,
    checklist,
  };
}
