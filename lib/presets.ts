import type { DemoPreset } from "./types";

export const DEMO_PRESETS: DemoPreset[] = [
  {
    id: "preset-hackathon",
    badge: "Preset 1",
    title: "National Hackathon Submission",
    expectedTag: "DISQUALIFICATION TRAP",
    isDemo: true,
    shortDesc: "5 members, private 48 MB repo & 4m15s Drive video",
    officialRules: `NATIONAL CAMPUS INNOVATION HACKATHON 2026 — OFFICIAL SUBMISSION RULES:
1. Repository Visibility & Freshness: Code must be hosted in a public GitHub repository created AFTER the official hackathon kickoff (Dec 6, 10:00 AM). Pre-existing or private repositories will be rejected automatically.
2. Team Size Cap: Maximum 4 members per team (all contributors, mentors counted in roster, and designers included).
3. Repository Size Limit: Total GitHub repository size must not exceed 10 MB (exclude node_modules, build artifacts, and large binary datasets).
4. Demo Video Format: Submit a maximum 3-minute demo video hosted as an unlisted YouTube or Loom link. Google Drive, Dropbox, or private links are strictly prohibited and not evaluated.
5. Mandatory Documentation: Repository root must include a README.md with local setup steps, architecture overview, and tech stack.`,
    currentStatus: `Team "ByteBuilders" currently has 5 members listed on the Devfolio/portal roster (4 developers + 1 senior mentor counted as a team member).
Our GitHub repository is currently Private while we finalize the UI, and we haven't double-checked the repo creation timestamp yet.
Total repository size is currently 48 MB because node_modules and uncompressed demo PNG/MP4 assets were committed earlier.
Our walkthrough demo video is 4m 15s long and uploaded to Google Drive ("Anyone with the link").`,
  },
  {
    id: "preset-fyp-ordinance",
    badge: "Preset 2",
    title: "Final Year Project & Exam Ordinance",
    expectedTag: "AT RISK",
    isDemo: true,
    shortDesc: "76% attendance, 14.5% Turnitin, unsigned certificate",
    officialRules: `UNIVERSITY B.TECH FINAL YEAR PROJECT & EXAM ORDINANCE (SEM VIII):
1. Attendance Eligibility: Minimum 75% overall attendance in project lab & seminar sessions is mandatory to appear for the external viva.
2. Plagiarism Threshold: Official Turnitin similarity report must be strictly < 15% (excluding bibliography and quotes).
3. Submission Format & Deadline: Final report must be submitted as both a hardcopy spiral-bound volume AND an online PDF upload on the Exam Portal before 5:00 PM on Dec 8.
4. Guide Certification: The project certificate page must carry the physical or verified digital signature of the assigned Faculty Guide prior to binding.
5. Formatting Standard: Report must strictly follow IEEE two-column formatting template.`,
    currentStatus: `Current semester attendance stands at 76% as per ERP portal.
Turnitin similarity check returned 14.5% (borderline) on the draft checked yesterday.
IEEE two-column formatting is completely done and the digital PDF export is ready.
However, our Faculty Guide hasn't signed the certificate page yet, and the spiral-bound hardcopy isn't printed yet.`,
  },
  {
    id: "preset-scholarship",
    badge: "Preset 3",
    title: "Merit-cum-Means Scholarship Circular",
    expectedTag: "SAFE TO SUBMIT",
    isDemo: true,
    shortDesc: "CGPA 8.6, ₹5.4L May 2026 cert, 0 backlogs, Aadhaar bank",
    officialRules: `STATE MERIT-CUM-MEANS CAMPUS SCHOLARSHIP CIRCULAR 2026-27:
1. Academic Merit: Applicant must hold a cumulative CGPA >= 8.0 up to the latest declared semester.
2. Family Income Ceiling: Annual family income must be < ₹8,00,000, supported by a valid Tehsildar income certificate issued after April 2026.
3. Academic Standing: Student must have no active backlogs / zero pending arrear papers at the time of application.
4. Direct Benefit Transfer (DBT): Student's bank account must be actively seeded with Aadhaar (NPCI mapper active).`,
    currentStatus: `Current CGPA is 8.6 across all semesters.
Annual family income is ₹5.4L with a valid Tehsildar income certificate issued in May 2026.
Academic record shows 0 active backlogs.
SBI savings bank account is verified as seeded with Aadhaar for DBT.`,
  },
];
