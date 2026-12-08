import test from "node:test";
import assert from "node:assert/strict";
import {
  buildChannelDispatchLinks,
  buildPersonalizedHeadline,
  evaluateUrgentDeadlines,
  getProfileInitials,
  isProfileConnected,
  sanitizeWhatsAppNumber,
} from "../lib/reminderUtils.ts";
import type { DeadlineItem, StudentProfile } from "../lib/types.ts";

const sampleProfile: StudentProfile = {
  fullName: "Vedant Chaudhari",
  collegeOrBranch: "B.Tech Computer Engineering",
  gmail: "vedant@gmail.com",
  whatsapp: "+91 98765 43210",
  telegram: "@vedantc",
  instagram: "@vedant.ig",
  leadTimeRules: {
    remind24h: true,
    remind3h: true,
    alertOverdue: true,
    browserPush: false,
  },
};

test("getProfileInitials and isProfileConnected handle empty and full profiles", () => {
  assert.equal(getProfileInitials("Vedant Chaudhari"), "VC");
  assert.equal(getProfileInitials("Vedant"), "VE");
  assert.equal(getProfileInitials("   "), "");
  assert.equal(isProfileConnected(sampleProfile), true);
  assert.equal(
    isProfileConnected({
      ...sampleProfile,
      gmail: "",
      whatsapp: "",
      telegram: "",
      instagram: "",
    }),
    false
  );
  assert.equal(sanitizeWhatsAppNumber("+91 98765-43210"), "919876543210");
});

test("evaluateUrgentDeadlines detects overdue, due today, and due within 24h", () => {
  const now = new Date(2026, 11, 8, 12, 0, 0); // Dec 8, 2026
  const items: DeadlineItem[] = [
    {
      id: "d-overdue",
      title: "Lab Journal",
      category: "Exams",
      dueDateIso: "2026-12-06",
      completed: false,
      sourceType: "USER_CREATED",
      createdAt: "2026-12-01T00:00:00Z",
    },
    {
      id: "d-today",
      title: "Hackathon Final Submission",
      category: "Hackathons",
      dueDateIso: "2026-12-08",
      completed: false,
      sourceType: "USER_CREATED",
      createdAt: "2026-12-01T00:00:00Z",
    },
    {
      id: "d-tomorrow",
      title: "Synopsis PDF",
      category: "Project Submissions",
      dueDateIso: "2026-12-09",
      completed: false,
      sourceType: "USER_CREATED",
      createdAt: "2026-12-01T00:00:00Z",
    },
    {
      id: "d-later",
      title: "Future Scholarship",
      category: "Scholarships",
      dueDateIso: "2026-12-20",
      completed: false,
      sourceType: "USER_CREATED",
      createdAt: "2026-12-01T00:00:00Z",
    },
  ];

  const matches = evaluateUrgentDeadlines(items, sampleProfile.leadTimeRules, now);
  assert.equal(matches.length, 3);
  assert.equal(matches[0].reason, "overdue");
  assert.equal(matches[1].reason, "closing");
  assert.equal(matches[2].reason, "within24h");
  assert.equal(
    buildPersonalizedHeadline(sampleProfile, matches[1]),
    "Heads up, Vedant — Hackathon Final Submission closes today"
  );
});

test("buildChannelDispatchLinks builds pre-filled Gmail, WhatsApp, Telegram, and IG links", () => {
  const deadline: DeadlineItem = {
    id: "d-1",
    title: "SIH Registration",
    category: "Hackathons",
    dueDateIso: "2026-12-08",
    notes: "Repo must be public",
    completed: false,
    sourceType: "USER_CREATED",
    officialUrl: "https://example.org/sih",
    createdAt: "2026-12-01T00:00:00Z",
  };

  const links = buildChannelDispatchLinks(
    deadline,
    sampleProfile,
    "http://localhost:3001",
    "closes today"
  );

  assert.ok(links.gmailUrl.startsWith("https://mail.google.com/mail/?view=cm&fs=1&to=vedant%40gmail.com"));
  assert.ok(links.whatsappUrl.startsWith("https://wa.me/919876543210?text="));
  assert.ok(links.telegramUrl.startsWith("https://t.me/share/url?url="));
  assert.equal(links.instagramUrl, "https://www.instagram.com/direct/inbox/");
  assert.ok(links.message.includes("SIH Registration"));
});
