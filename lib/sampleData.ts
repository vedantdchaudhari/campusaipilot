import { DEMO_PRESETS } from "./presets";
import { runDeterministicAudit } from "./trapScanner";
import type {
  AuditResult,
  DeadlineItem,
  HackathonEvent,
  OpportunityCategory,
  OpportunityItem,
  RecentlyViewedItem,
} from "./types";

export interface DemoSearchTemplate {
  id: string;
  title: string;
  mode: "Offline" | "Online" | "Hybrid";
  location: string;
  category: string;
  googleQuery: string;
  isDemo: true;
}

export const DEMO_HACKATHONS: HackathonEvent[] = [
  {
    id: "demo-hack-pune-smart-campus",
    sourcePlatform: "Google Custom Search",
    verificationTier: "SEARCH_SNIPPET",
    name: "Pune Smart Campus Innovation Hackathon 2026",
    organizer: "Pune Collegiate Tech Consortium (Demo Sample)",
    description:
      "36-hour offline campus build sprint focused on smart campus mobility, AI rule-checking assistants, and civic sustainability solutions.",
    city: "Pune",
    venue: "Pune Engineering Innovation Hub, Maharashtra",
    mode: "Offline",
    startDate: "2026-12-19",
    startDateIso: "2026-12-19",
    registrationDeadline: "2026-12-14",
    registrationDeadlineIso: "2026-12-14",
    deadlineLabel: "Closes Dec 14, 2026",
    closingSoon: true,
    prizePool: "₹1,50,000 + Internship Tracks",
    eligibility: [
      "Undergraduate & Postgraduate students from recognized Indian colleges",
      "Team size: 2 to 4 members (same institution preferred)",
      "Public GitHub repo created after kickoff, max 10 MB, 3-min YouTube/Loom demo",
    ],
    teamSizeLabel: "2–4 members",
    minTeamSize: 2,
    maxTeamSize: 4,
    isFree: true,
    studentEligible: true,
    registrationStatus: "Open for Registration",
    registrationUrl:
      'https://www.google.com/search?q=site%3Aunstop.com+OR+site%3Adevfolio.co+%22hackathon%22+%22Pune%22+2026+registration',
    officialSourceUrl:
      'https://www.google.com/search?q=site%3Aunstop.com+OR+site%3Adevfolio.co+%22hackathon%22+%22Pune%22+2026',
    lastVerifiedAt: "2026-12-08T06:00:00.000Z",
    featured: true,
    themes: ["AI / ML", "Smart Campus", "Web / App"],
    isDemo: true,
  },
  {
    id: "demo-hack-all-india-ai",
    sourcePlatform: "Google Custom Search",
    verificationTier: "SEARCH_SNIPPET",
    name: "All-India Student AI & DevTools Sprint",
    organizer: "India Open Builders Collective (Demo Sample)",
    description:
      "Pan-India online hackathon inviting student developers to ship practical AI workflow tools, document analyzers, and accessibility apps.",
    city: "Online",
    venue: "Pan-India Virtual Track",
    mode: "Online",
    startDate: "2026-12-21",
    startDateIso: "2026-12-21",
    registrationDeadline: "2026-12-18",
    registrationDeadlineIso: "2026-12-18",
    deadlineLabel: "Closes Dec 18, 2026",
    closingSoon: false,
    prizePool: "₹2,00,000 Prize Pool",
    eligibility: [
      "Open to all college students across India",
      "Individual or team of up to 4 members",
      "Free entry; original code hosted in a public repository with README.md",
    ],
    teamSizeLabel: "1–4 members",
    minTeamSize: 1,
    maxTeamSize: 4,
    isFree: true,
    studentEligible: true,
    registrationStatus: "Open for Registration",
    registrationUrl:
      'https://www.google.com/search?q=site%3Adevfolio.co+OR+site%3Aunstop.com+%22online+hackathon%22+India+AI+students+2026',
    officialSourceUrl:
      'https://www.google.com/search?q=site%3Adevfolio.co+OR+site%3Aunstop.com+%22online+hackathon%22+India+2026',
    lastVerifiedAt: "2026-12-08T06:00:00.000Z",
    featured: true,
    themes: ["AI / ML", "Open Innovation", "Cloud"],
    isDemo: true,
  },
  {
    id: "demo-hack-fintech-hybrid",
    sourcePlatform: "Google Custom Search",
    verificationTier: "SEARCH_SNIPPET",
    name: "National FinTech & Cyber Resilience Challenge",
    organizer: "National Campus FinTech Forum (Demo Sample)",
    description:
      "Hybrid student engineering challenge covering UPI fraud detection, student credit literacy, and zero-trust web security.",
    city: "Bengaluru",
    venue: "Bengaluru Tech Park & Online Prelims",
    mode: "Hybrid",
    startDate: "2027-01-09",
    startDateIso: "2027-01-09",
    registrationDeadline: "2026-12-28",
    registrationDeadlineIso: "2026-12-28",
    deadlineLabel: "Closes Dec 28, 2026",
    closingSoon: false,
    prizePool: "₹3,00,000 + Fast-Track Interviews",
    eligibility: [
      "B.E. / B.Tech / MCA / M.Sc. students with valid college ID",
      "Team size: 2 to 4 members; free student registration",
      "Preliminary prototype deck + GitHub repository required",
    ],
    teamSizeLabel: "2–4 members",
    minTeamSize: 2,
    maxTeamSize: 4,
    isFree: true,
    studentEligible: true,
    registrationStatus: "Upcoming",
    registrationUrl:
      'https://www.google.com/search?q=site%3Aunstop.com+FinTech+Cybersecurity+hackathon+India+students+2026+2027',
    officialSourceUrl:
      'https://www.google.com/search?q=site%3Aunstop.com+FinTech+hackathon+India+2026',
    lastVerifiedAt: "2026-12-08T06:00:00.000Z",
    featured: false,
    themes: ["Cybersecurity", "Web / App", "Blockchain"],
    isDemo: true,
  },
];

export const DEMO_OPPORTUNITIES: OpportunityItem[] = [
  {
    id: "demo-opp-merit-scholarship",
    category: "Scholarships",
    name: "State & AICTE Merit-cum-Means Scholarship",
    organizer: "National & State Scholarship Portal (Demo Sample)",
    description:
      "Annual tuition & maintenance grant for undergraduate engineering students maintaining CGPA >= 8.0 with verified family income below ₹8,00,000.",
    eligibility: [
      "Minimum CGPA 8.0 with 0 active backlogs",
      "Annual family income < ₹8,00,000 with Tehsildar certificate issued after April 2026",
      "Aadhaar-seeded (NPCI mapped) student bank account",
    ],
    mode: "Online",
    location: "All India",
    importantDates: "Apply by Dec 28, 2026",
    deadlineIso: "2026-12-28",
    rewardOrStipend: "Up to ₹50,000 / year",
    registrationStatus: "Open for Registration",
    officialSource: "Google Search Verification",
    officialSourceUrl:
      'https://www.google.com/search?q=site%3Ascholarships.gov.in+OR+site%3Aaicte-india.org+engineering+scholarship+2026',
    applicationUrl:
      'https://www.google.com/search?q=site%3Ascholarships.gov.in+OR+site%3Aaicte-india.org+engineering+scholarship+2026',
    verificationTier: "SEARCH_SNIPPET",
    lastVerifiedAt: "2026-12-08T06:00:00.000Z",
    tags: ["B.Tech", "Merit", "Income < ₹8L", "DBT"],
    isDemo: true,
  },
  {
    id: "demo-opp-iit-research",
    category: "Research Opportunities",
    name: "IIT / IISc Summer Research Fellowship Track",
    organizer: "Indian Academic Research Consortia (Demo Sample)",
    description:
      "8-week mentored summer research internship across AI systems, robotics, and sustainable computing labs at premier Indian institutes.",
    eligibility: [
      "Pre-final / 3rd-year B.Tech or M.Tech students",
      "Updated CV, academic transcript, and 1-page Statement of Purpose required",
      "CGPA >= 7.5 recommended",
    ],
    mode: "Hybrid",
    location: "India (IIT / IISc Campuses)",
    importantDates: "Apply by Dec 22, 2026",
    deadlineIso: "2026-12-22",
    rewardOrStipend: "₹15,000 / month + Campus Accommodation",
    registrationStatus: "Open for Registration",
    officialSource: "Google Search Verification",
    officialSourceUrl:
      'https://www.google.com/search?q=%22summer+research+internship%22+OR+%22fellowship%22+site%3A.ac.in+engineering+2027',
    applicationUrl:
      'https://www.google.com/search?q=%22summer+research+internship%22+OR+%22fellowship%22+site%3A.ac.in+engineering+2027',
    verificationTier: "SEARCH_SNIPPET",
    lastVerifiedAt: "2026-12-08T06:00:00.000Z",
    tags: ["Research", "IIT / IISc", "Summer 2027"],
    isDemo: true,
  },
  {
    id: "demo-opp-ai-internship",
    category: "Internships",
    name: "AI & Full-Stack Product Engineering Intern",
    organizer: "CampusTech Labs India (Demo Sample)",
    description:
      "Hands-on 6-month student engineering internship working on TypeScript, Next.js, document parsing pipelines, and LLM evaluation harnesses.",
    eligibility: [
      "Final or pre-final year CSE / IT / E&TC students",
      "Public GitHub portfolio with at least 2 full-stack projects",
      "Available 20+ hours/week (Hybrid Pune or Remote)",
    ],
    mode: "Hybrid",
    location: "Pune / Remote, India",
    importantDates: "Apply by Dec 20, 2026",
    deadlineIso: "2026-12-20",
    rewardOrStipend: "₹25,000 / month stipend",
    registrationStatus: "Open for Registration",
    officialSource: "Google Search Verification",
    officialSourceUrl:
      'https://www.google.com/search?q=software+AI+engineering+internship+Pune+India+students+2026+2027',
    applicationUrl:
      'https://www.google.com/search?q=software+AI+engineering+internship+Pune+India+students+2026+2027',
    verificationTier: "SEARCH_SNIPPET",
    lastVerifiedAt: "2026-12-08T06:00:00.000Z",
    tags: ["Next.js", "TypeScript", "AI"],
    isDemo: true,
  },
  {
    id: "demo-opp-cloud-workshop",
    category: "Workshops",
    name: "Cloud Native & AI Reliability Campus Bootcamp",
    organizer: "Pune Student Developer Chapter (Demo Sample)",
    description:
      "Weekend hands-on workshop covering containerization, automated testing, and deploying AI web apps cleanly.",
    eligibility: [
      "Open to all college students with a laptop",
      "Free student pass upon college email verification",
    ],
    mode: "Offline",
    location: "Pune, Maharashtra",
    importantDates: "RSVP by Dec 16, 2026",
    deadlineIso: "2026-12-16",
    rewardOrStipend: "Free Entry + Verified Certificate",
    registrationStatus: "Open for Registration",
    officialSource: "Google Search Verification",
    officialSourceUrl:
      'https://www.google.com/search?q=cloud+AI+student+workshop+Pune+2026',
    applicationUrl:
      'https://www.google.com/search?q=cloud+AI+student+workshop+Pune+2026',
    verificationTier: "SEARCH_SNIPPET",
    lastVerifiedAt: "2026-12-08T06:00:00.000Z",
    tags: ["Cloud", "Workshop", "Pune"],
    isDemo: true,
  },
];

export const DEMO_DEADLINES: DeadlineItem[] = [
  {
    id: "demo-dl-1",
    title: "[Demo] Final Year Project Synopsis PDF Upload",
    category: "Project Submissions",
    dueDateIso: "2026-12-10",
    notes: "Get guide signature on certificate page before uploading PDF.",
    completed: false,
    sourceType: "USER_CREATED",
    createdAt: "2026-12-08T06:00:00.000Z",
    isDemo: true,
  },
  {
    id: "demo-dl-2",
    title: "[Demo] Pune Smart Campus Hackathon Registration",
    category: "Hackathons",
    dueDateIso: "2026-12-14",
    notes: "Verify GitHub repo is public and under 10 MB before submitting.",
    completed: false,
    sourceType: "USER_CREATED",
    createdAt: "2026-12-08T06:00:00.000Z",
    isDemo: true,
  },
  {
    id: "demo-dl-3",
    title: "[Demo] Summer Research Fellowship Application",
    category: "Internships",
    dueDateIso: "2026-12-22",
    notes: "Attach updated resume and 1-page statement of purpose.",
    completed: false,
    sourceType: "USER_CREATED",
    createdAt: "2026-12-08T06:00:00.000Z",
    isDemo: true,
  },
  {
    id: "demo-dl-4",
    title: "[Demo] End-Semester Practical Viva & Lab Journal",
    category: "Exams",
    dueDateIso: "2026-12-05",
    notes: "Sample overdue item to demonstrate overdue filter & alert badge.",
    completed: false,
    sourceType: "USER_CREATED",
    createdAt: "2026-12-08T06:00:00.000Z",
    isDemo: true,
  },
];

export const PAN_INDIA_SEARCH_PRESETS: DemoSearchTemplate[] = [
  {
    id: "search-pune-offline",
    title: "Offline Hackathons in Pune",
    mode: "Offline",
    location: "Pune, Maharashtra",
    category: "AI / Software",
    googleQuery:
      'site:unstop.com OR site:devfolio.co "hackathon" "Pune" "2026" OR "2027" registration',
    isDemo: true,
  },
  {
    id: "search-india-online",
    title: "All-India Student Hackathons (Online)",
    mode: "Online",
    location: "India",
    category: "Open Innovation",
    googleQuery:
      'site:devfolio.co OR site:unstop.com "online hackathon" India college students "2026" OR "2027"',
    isDemo: true,
  },
  {
    id: "search-scholarships-india",
    title: "Engineering & Merit Scholarships (India)",
    mode: "Online",
    location: "All India",
    category: "Scholarships",
    googleQuery:
      'site:scholarships.gov.in OR site:aicte-india.org engineering scholarship application "2026"',
    isDemo: true,
  },
  {
    id: "search-iit-research",
    title: "IIT / IISc Summer Research Internships",
    mode: "Hybrid",
    location: "India",
    category: "Research Opportunities",
    googleQuery:
      '"summer research internship" OR "fellowship" site:.ac.in engineering students "2027"',
    isDemo: true,
  },
];

export const OPPORTUNITY_QUICK_CHIPS: Array<{
  id: string;
  label: string;
  category: OpportunityCategory;
  query: string;
  location: string;
}> = [
  {
    id: "opp-chip-scholarships",
    label: "Scholarships (India)",
    category: "Scholarships",
    query: "merit engineering",
    location: "India",
  },
  {
    id: "opp-chip-research",
    label: "IIT / IISc Research",
    category: "Research Opportunities",
    query: "summer research fellowship",
    location: "India",
  },
  {
    id: "opp-chip-internships",
    label: "AI / Software Internships",
    category: "Internships",
    query: "AI full-stack",
    location: "Pune",
  },
];

export const DEMO_RECENTLY_VIEWED: RecentlyViewedItem[] = [
  {
    id: DEMO_HACKATHONS[0].id,
    kind: "Hackathon",
    title: DEMO_HACKATHONS[0].name,
    subtitle: "Pune • Offline • Closes Dec 14",
    url: DEMO_HACKATHONS[0].officialSourceUrl,
    viewedAt: "2026-12-08T06:00:00.000Z",
    isDemo: true,
  },
  {
    id: DEMO_OPPORTUNITIES[0].id,
    kind: "Opportunity",
    title: DEMO_OPPORTUNITIES[0].name,
    subtitle: "Scholarships • All India",
    url: DEMO_OPPORTUNITIES[0].officialSourceUrl,
    viewedAt: "2026-12-08T05:50:00.000Z",
    isDemo: true,
  },
];

export function buildDemoAuditHistory(): AuditResult[] {
  const trapAudit = runDeterministicAudit(
    DEMO_PRESETS[0].officialRules,
    DEMO_PRESETS[0].currentStatus,
    `[Demo] ${DEMO_PRESETS[0].title}`
  );
  const riskAudit = runDeterministicAudit(
    DEMO_PRESETS[1].officialRules,
    DEMO_PRESETS[1].currentStatus,
    `[Demo] ${DEMO_PRESETS[1].title}`
  );

  return [
    {
      ...trapAudit,
      id: "demo-audit-hackathon-trap",
      timestamp: "2026-12-08T05:30:00.000Z",
      isDemo: true,
    },
    {
      ...riskAudit,
      id: "demo-audit-fyp-risk",
      timestamp: "2026-12-08T04:45:00.000Z",
      isDemo: true,
    },
  ];
}
