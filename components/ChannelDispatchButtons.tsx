"use client";

import { useState } from "react";
import { Mail, MessageCircle, Send, Instagram, Check, Sparkles } from "lucide-react";
import { buildChannelDispatchLinks, isValidEmail } from "@/lib/reminderUtils";
import type { DeadlineItem, StudentProfile } from "@/lib/types";

interface ChannelDispatchButtonsProps {
  deadline: DeadlineItem;
  profile: StudentProfile;
  timingLabel?: string;
  serverEmailConfigured?: boolean;
  onServerEmailSent?: (deadlineId: string, sentAt: string) => void;
  onNotifyToast?: (msg: string) => void;
  compact?: boolean;
}

export function ChannelDispatchButtons({
  deadline,
  profile,
  timingLabel,
  serverEmailConfigured = false,
  onServerEmailSent,
  onNotifyToast,
  compact = false,
}: ChannelDispatchButtonsProps) {
  const [sendingServer, setSendingServer] = useState(false);
  const [copiedIg, setCopiedIg] = useState(false);

  const appUrl =
    typeof window !== "undefined" ? window.location.origin : "https://campuspilot.local";
  const links = buildChannelDispatchLinks(deadline, profile, appUrl, timingLabel);

  const handleInstagramDispatch = async () => {
    try {
      await navigator.clipboard.writeText(links.message);
      setCopiedIg(true);
      setTimeout(() => setCopiedIg(false), 2500);
      onNotifyToast?.("Reminder copied — paste in your Instagram DM.");
    } catch {
      onNotifyToast?.("Open Instagram DM and paste your deadline note.");
    }
    window.open(links.instagramUrl, "_blank", "noopener,noreferrer");
  };

  const handleSendServerEmail = async () => {
    if (!isValidEmail(profile.gmail)) {
      onNotifyToast?.("Add a valid Primary Gmail address in your Profile first.");
      return;
    }
    setSendingServer(true);
    try {
      const res = await fetch("/api/remind", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          to: profile.gmail.trim(),
          studentName: profile.fullName.trim() || "Student",
          deadlineTitle: deadline.title,
          category: deadline.category,
          dueDateIso: deadline.dueDateIso,
          timingLabel,
          notes: deadline.notes,
          officialUrl: deadline.officialUrl,
        }),
      });
      const json = (await res.json()) as {
        sent?: boolean;
        sentAt?: string;
        reason?: string;
        error?: string;
      };
      if (json.sent && json.sentAt) {
        onServerEmailSent?.(deadline.id, json.sentAt);
        onNotifyToast?.(`Email alert sent to ${profile.gmail.trim()}.`);
      } else {
        onNotifyToast?.(
          json.reason || json.error || "Server email unavailable — use Gmail Compose."
        );
      }
    } catch {
      onNotifyToast?.("Could not reach /api/remind — use 1-click Gmail Compose.");
    } finally {
      setSendingServer(false);
    }
  };

  const btnPad = compact ? "px-2 py-1 text-[10px]" : "px-2.5 py-1.5 text-[11px]";

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <a
        href={links.gmailUrl}
        target="_blank"
        rel="noopener noreferrer"
        title={
          profile.gmail.trim()
            ? `Open pre-filled Gmail compose to ${profile.gmail.trim()}`
            : "Open pre-filled Gmail compose (add your Gmail in Profile to auto-fill recipient)"
        }
        className={`inline-flex items-center gap-1 rounded-md border border-[#E11D48]/35 dark:border-[#F7768E]/40 bg-[#FDA4AF]/15 dark:bg-[#F7768E]/12 font-mono font-semibold text-[#E11D48] dark:text-[#F7768E] hover:opacity-90 transition-opacity ${btnPad}`}
      >
        <Mail className="h-3 w-3 shrink-0" />
        <span>Gmail</span>
      </a>

      <a
        href={links.whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        title={
          profile.whatsapp.trim()
            ? `Send WhatsApp reminder to ${profile.whatsapp.trim()}`
            : "Open WhatsApp with pre-filled deadline message"
        }
        className={`inline-flex items-center gap-1 rounded-md border border-[#0D9488]/35 dark:border-[#73DACA]/40 bg-[#5EEAD4]/20 dark:bg-[#73DACA]/12 font-mono font-semibold text-[#0D9488] dark:text-[#73DACA] hover:opacity-90 transition-opacity ${btnPad}`}
      >
        <MessageCircle className="h-3 w-3 shrink-0" />
        <span>WhatsApp</span>
      </a>

      <a
        href={links.telegramUrl}
        target="_blank"
        rel="noopener noreferrer"
        title={
          profile.telegram.trim()
            ? `Share to Telegram (${profile.telegram.trim()})`
            : "Share to Telegram Saved Messages or study group"
        }
        className={`inline-flex items-center gap-1 rounded-md border border-[#3B5BDB]/35 dark:border-[#7AA2F7]/40 bg-[#3B5BDB]/10 dark:bg-[#7AA2F7]/15 font-mono font-semibold text-[#3B5BDB] dark:text-[#7AA2F7] hover:opacity-90 transition-opacity ${btnPad}`}
      >
        <Send className="h-3 w-3 shrink-0" />
        <span>Telegram</span>
      </a>

      <button
        type="button"
        onClick={() => void handleInstagramDispatch()}
        title="Copy formatted deadline alert and open Instagram Direct Inbox"
        className={`inline-flex items-center gap-1 rounded-md border border-[#7048E8]/35 dark:border-[#BB9AF7]/40 bg-[#7048E8]/10 dark:bg-[#BB9AF7]/15 font-mono font-semibold text-[#7048E8] dark:text-[#BB9AF7] hover:opacity-90 transition-opacity cursor-pointer ${btnPad}`}
      >
        {copiedIg ? (
          <Check className="h-3 w-3 shrink-0" />
        ) : (
          <Instagram className="h-3 w-3 shrink-0" />
        )}
        <span>{copiedIg ? "Copied! Open IG" : "Instagram"}</span>
      </button>

      {serverEmailConfigured && isValidEmail(profile.gmail) && (
        <button
          type="button"
          disabled={sendingServer}
          onClick={() => void handleSendServerEmail()}
          title="Send automated email via /api/remind"
          className={`inline-flex items-center gap-1 rounded-md border border-[#B45309]/35 dark:border-[#E0AF68]/40 bg-[#FDE68A]/20 dark:bg-[#E0AF68]/15 font-mono font-semibold text-[#B45309] dark:text-[#E0AF68] hover:opacity-90 disabled:opacity-50 cursor-pointer ${btnPad}`}
        >
          <Sparkles className="h-3 w-3 shrink-0" />
          <span>{sendingServer ? "Sending..." : "Auto Email"}</span>
        </button>
      )}
    </div>
  );
}
