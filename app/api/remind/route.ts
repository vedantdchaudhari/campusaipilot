import { NextRequest, NextResponse } from "next/server";
import { isValidEmail } from "@/lib/reminderUtils";

interface RemindRequestBody {
  to?: string;
  studentName?: string;
  deadlineTitle?: string;
  category?: string;
  dueDateIso?: string;
  timingLabel?: string;
  notes?: string;
  officialUrl?: string | null;
}

function getEmailProvider(): "resend" | "webhook" | null {
  if (process.env.RESEND_API_KEY?.trim()) return "resend";
  if (process.env.EMAIL_WEBHOOK_URL?.trim()) return "webhook";
  return null;
}

export async function GET() {
  const provider = getEmailProvider();
  return NextResponse.json({
    serverEmailConfigured: provider !== null,
    provider,
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as RemindRequestBody;
    const to = typeof body.to === "string" ? body.to.trim() : "";
    const deadlineTitle =
      typeof body.deadlineTitle === "string" ? body.deadlineTitle.trim() : "";

    if (!isValidEmail(to)) {
      return NextResponse.json(
        { sent: false, error: "A valid recipient Gmail address is required." },
        { status: 400 }
      );
    }

    if (!deadlineTitle) {
      return NextResponse.json(
        { sent: false, error: "deadlineTitle is required." },
        { status: 400 }
      );
    }

    const provider = getEmailProvider();
    if (!provider) {
      return NextResponse.json({
        sent: false,
        configured: false,
        reason:
          "Automated server email is not configured in .env.local (RESEND_API_KEY or EMAIL_WEBHOOK_URL). Use 1-click Gmail Compose dispatch instead.",
      });
    }

    const studentName =
      typeof body.studentName === "string" && body.studentName.trim()
        ? body.studentName.trim()
        : "Student";
    const category =
      typeof body.category === "string" && body.category.trim()
        ? body.category.trim()
        : "Deadline";
    const dueDateIso =
      typeof body.dueDateIso === "string" ? body.dueDateIso.trim() : "";
    const timingLabel =
      typeof body.timingLabel === "string" ? body.timingLabel.trim() : "";

    const subject = `[CampusPilot AI] Reminder: ${deadlineTitle}`;
    const textLines = [
      `Hi ${studentName},`,
      "",
      `Your deadline "${deadlineTitle}" (${category}) ${timingLabel || "is coming up"}.`,
      dueDateIso ? `Due Date: ${dueDateIso}` : "",
      body.notes ? `Notes: ${body.notes}` : "",
      body.officialUrl ? `Official Link: ${body.officialUrl}` : "",
      "",
      "— CampusPilot AI Deadline Radar",
    ]
      .filter(Boolean)
      .join("\n");

    if (provider === "resend") {
      const fromAddress =
        process.env.RESEND_FROM_EMAIL?.trim() ||
        "CampusPilot AI <onboarding@resend.dev>";
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY?.trim()}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: fromAddress,
          to: [to],
          subject,
          text: textLines,
        }),
      });

      if (!res.ok) {
        const errText = await res.text();
        return NextResponse.json(
          {
            sent: false,
            configured: true,
            error: `Email provider returned HTTP ${res.status}: ${errText.slice(0, 160)}`,
          },
          { status: 502 }
        );
      }

      return NextResponse.json({
        sent: true,
        configured: true,
        provider: "resend",
        sentAt: new Date().toISOString(),
      });
    }

    const webhookRes = await fetch(process.env.EMAIL_WEBHOOK_URL!.trim(), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        to,
        subject,
        text: textLines,
        studentName,
        deadlineTitle,
        category,
        dueDateIso,
      }),
    });

    if (!webhookRes.ok) {
      return NextResponse.json(
        {
          sent: false,
          configured: true,
          error: `Webhook returned HTTP ${webhookRes.status}`,
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      sent: true,
      configured: true,
      provider: "webhook",
      sentAt: new Date().toISOString(),
    });
  } catch (err) {
    return NextResponse.json(
      {
        sent: false,
        error: err instanceof Error ? err.message : "Failed to process reminder.",
      },
      { status: 500 }
    );
  }
}
