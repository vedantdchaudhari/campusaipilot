# CampusPilot AI

> *"Discover Opportunities. Verify Requirements. Shape Your Future."*

A complete, lightweight, zero-database 7-tab student opportunity and campus compliance platform built with **Next.js (App Router) + TypeScript + Tailwind CSS + Lucide Icons + `localStorage`**.

## 7 Independent Modules (Each with 1-Click Reset)

1. **Dashboard:** Live student overview calculated strictly from actual `localStorage` data (saved hackathons, opportunities, pending tasks, upcoming deadlines, recent audits, and recently viewed items).
2. **Rule Checker (RuleTrap Engine):** Paste official rules or upload `.pdf`/`.txt`/`.md` notices, compare against your status, inspect `PASS` / `FAIL` / `UNKNOWN` findings with `HIGH`/`MEDIUM`/`LOW` priority, track fix checklists, and download `.md` compliance reports.
3. **Hack Search:** Live hackathon discovery via Unstop & Devpost public feeds (+ optional Google Custom Search API & dynamic Google Search fallback) with city/place/online/category/status filters and 1-click **Check with RuleTrap Checker**.
4. **Opportunities:** 7 independent discovery categories (`Internships`, `Scholarships`, `Workshops`, `Fellowships`, `Research Opportunities`, `Coding Competitions`, `Student Development Programs` incl. Campus Communities) with category-specific filters and Google Search fallback.
5. **Deadline Radar:** Personal deadline manager with auto-sync from valid saved item dates, manual CRUD, urgency badges, overdue/completed tabs, and an interactive monthly calendar view.
6. **Saved Items:** Organized collection across Hackathons, Internships, Scholarships, Workshops, and Other Opportunities with search and category filtering.
7. **Audit History:** Dedicated RuleTrap audit archive with `PASS`/`FAIL`/`UNKNOWN` breakdowns, search/status filtering, reopenable sessions, and downloadable reports.

## Quick Start

```bash
npm install
npm run dev
```

## Optional API Keys (`.env.local`)

- `GEMINI_API_KEY` or `OPENAI_API_KEY` — optional AI enhancement for `/api/audit` (works 100% natively without keys via the Deterministic Rule Engine).
- `GOOGLE_SEARCH_API_KEY` + `GOOGLE_SEARCH_CX` — optional Google Custom Search JSON API integration for Hack Search and Opportunities.

---

**Built with purpose by Vedant Chaudhari**
*CampusPilot AI — Discover Opportunities. Verify Requirements. Shape Your Future.*
