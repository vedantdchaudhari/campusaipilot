export type Verdict = "DISQUALIFICATION TRAP" | "AT RISK" | "SAFE TO SUBMIT";

export type CheckStatus = "VIOLATED" | "MISSING / UNVERIFIED" | "PASSED";

export type ConditionOutcome = "PASS" | "FAIL" | "UNKNOWN";

export type Severity = "HIGH" | "MEDIUM" | "LOW";

export type AuditEngine =
  | "deterministic"
  | "gemini"
  | "openai"
  | "groq"
  | "openrouter";

export type MainTab =
  | "dashboard"
  | "ruleChecker"
  | "hackSearch"
  | "opportunities"
  | "deadlines"
  | "saved"
  | "history";

export interface RuleCheckItem {
  id: string;
  category: string;
  extractedRule: string;
  currentReality: string;
  status: CheckStatus;
  severity: Severity;
  whyItTraps: string;
  borderline?: boolean;
  expectedHighlight?: string;
  violatedValue?: string;
}

export interface ChecklistTask {
  id: string;
  title: string;
  actionStep: string;
  severity: Severity;
  completed: boolean;
  relatedCheckId?: string;
}

export interface AuditResult {
  id: string;
  title: string;
  timestamp: string;
  officialRules: string;
  currentStatus: string;
  verdict: Verdict;
  complianceScore: number;
  executiveSummary: string;
  biggestThreat: string;
  engine: AuditEngine;
  fallbackNotice?: string;
  isDemo?: boolean;
  checks: RuleCheckItem[];
  checklist: ChecklistTask[];
}

export interface DemoPreset {
  id: string;
  badge: string;
  title: string;
  expectedTag: Verdict;
  shortDesc: string;
  isDemo?: boolean;
  officialRules: string;
  currentStatus: string;
}

export type HackathonMode = "Online" | "Offline" | "Hybrid" | "Unspecified";

export type HackathonRegStatus =
  | "Open for Registration"
  | "Upcoming"
  | "Closed"
  | "Unverified";

export type HackathonVerificationTier =
  | "VERIFIED_PUBLIC_FEED"
  | "SEARCH_SNIPPET"
  | "USER_ENTERED";

export interface HackathonEvent {
  id: string;
  sourcePlatform: "Unstop" | "Devpost" | "Google Custom Search";
  sourceRecordId?: string;
  verificationTier: HackathonVerificationTier;
  name: string;
  organizer: string;
  description: string;
  city: string;
  venue: string | null;
  mode: HackathonMode;
  startDate: string | null;
  startDateIso: string | null;
  registrationDeadline: string | null;
  registrationDeadlineIso: string | null;
  deadlineLabel: string | null;
  closingSoon: boolean;
  prizePool: string | null;
  eligibility: string[];
  teamSizeLabel: string | null;
  minTeamSize: number | null;
  maxTeamSize: number | null;
  isFree: boolean | null;
  studentEligible: boolean;
  registrationStatus: HackathonRegStatus;
  registrationUrl: string | null;
  officialSourceUrl: string;
  lastVerifiedAt: string;
  featured: boolean;
  themes: string[];
  isDemo?: boolean;
}

export interface HackathonSearchResponse {
  events: HackathonEvent[];
  featured: HackathonEvent[];
  sourcesUsed: string[];
  googleSearchConfigured: boolean;
  googleFallbackUrl: string;
  liveAvailable: boolean;
  message?: string;
}

export interface HackathonInterestNote {
  eventId: string;
  eventName: string;
  name: string;
  email: string;
  savedAt: string;
}

export type HackathonFilterKey =
  | "open"
  | "upcoming"
  | "online"
  | "offline"
  | "free"
  | "student"
  | "individual"
  | "team"
  | "closingSoon";

export type HackathonSortBy = "deadline" | "startDate" | "location";

export type ClubCategory =
  | "Technical"
  | "Coding"
  | "Robotics"
  | "Cultural"
  | "Sports"
  | "Entrepreneurship"
  | "Social Service"
  | "Academic";

export interface CollegeClubItem {
  id: string;
  collegeName: string;
  clubName: string;
  category: ClubCategory | string;
  city: string;
  description: string;
  activities: string[];
  coordinatorInfo: string | null;
  membershipRequirements: string | null;
  applicationStatus: "Open" | "Upcoming" | "Closed" | "Unverified";
  applicationDeadline: string | null;
  applicationDeadlineIso: string | null;
  officialJoinUrl: string | null;
  officialCollegeUrl: string | null;
  sourceName: string;
  verificationTier: HackathonVerificationTier;
  lastVerifiedAt: string;
}

export interface CollegeDirectoryMatch {
  name: string;
  country: string;
  webPages: string[];
  domains: string[];
}

export interface CollegeClubsResponse {
  clubs: CollegeClubItem[];
  colleges: CollegeDirectoryMatch[];
  googleSearchConfigured: boolean;
  googleFallbackUrl: string;
  liveAvailable: boolean;
  message?: string;
}

export type OpportunityCategory =
  | "Internships"
  | "Scholarships"
  | "Workshops"
  | "Fellowships"
  | "Research Opportunities"
  | "Coding Competitions"
  | "Student Development Programs";

export interface OpportunityItem {
  id: string;
  category: OpportunityCategory;
  name: string;
  organizer: string;
  description: string;
  eligibility: string[];
  mode: HackathonMode;
  location: string;
  importantDates: string | null;
  deadlineIso: string | null;
  rewardOrStipend: string | null;
  registrationStatus: HackathonRegStatus;
  officialSource: string;
  officialSourceUrl: string;
  applicationUrl: string | null;
  verificationTier: HackathonVerificationTier;
  lastVerifiedAt: string;
  tags: string[];
  isDemo?: boolean;
}

export interface OpportunitiesResponse {
  items: OpportunityItem[];
  sourcesUsed: string[];
  googleSearchConfigured: boolean;
  googleFallbackUrl: string;
  liveAvailable: boolean;
  message?: string;
}

export type DeadlineCategory =
  | "Hackathons"
  | "Scholarships"
  | "Internships"
  | "Exams"
  | "Project Submissions"
  | "Personal Tasks";

export interface DeadlineItem {
  id: string;
  title: string;
  category: DeadlineCategory;
  dueDateIso: string; // YYYY-MM-DD or ISO datetime
  notes?: string;
  completed: boolean;
  sourceType: "USER_CREATED" | "SYNCED_SAVED_ITEM";
  sourceItemId?: string;
  officialUrl?: string | null;
  createdAt: string;
  isDemo?: boolean;
  lastRemindedAt?: string;
}

export interface ReminderLeadTimeRules {
  remind24h: boolean;
  remind3h: boolean;
  alertOverdue: boolean;
  browserPush: boolean;
}

export interface StudentProfile {
  fullName: string;
  collegeOrBranch: string;
  gmail: string;
  whatsapp: string;
  telegram: string;
  instagram: string;
  leadTimeRules: ReminderLeadTimeRules;
  updatedAt?: string;
}

export interface RecentlyViewedItem {
  id: string;
  kind: "Hackathon" | "Opportunity";
  title: string;
  subtitle: string;
  url: string | null;
  viewedAt: string;
  isDemo?: boolean;
}
