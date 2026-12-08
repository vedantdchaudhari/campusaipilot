import { runDeterministicAudit } from "./trapScanner.ts";
import type {
  AuditEngine,
  AuditResult,
  CheckStatus,
  ChecklistTask,
  RuleCheckItem,
  Severity,
  Verdict,
} from "./types";

export type AIProvider = Exclude<AuditEngine, "deterministic">;

export function getConfiguredProvider(): AIProvider | null {
  if (process.env.GEMINI_API_KEY?.trim()) return "gemini";
  if (process.env.OPENAI_API_KEY?.trim()) return "openai";
  if (process.env.GROQ_API_KEY?.trim()) return "groq";
  if (process.env.OPENROUTER_API_KEY?.trim()) return "openrouter";
  return null;
}

export function isVisionCapable(provider: AIProvider | null): boolean {
  return provider === "gemini" || provider === "openai";
}

function buildSystemPrompt(): string {
  return `You are RuleTrap, the compliance checker inside CampusPilot AI.
Compare OFFICIAL_RULES against CURRENT_STATUS and detect every fine-print trap, numeric threshold mismatch, missing signature/document, format violation, or deadline risk.

Return ONLY valid JSON with this exact shape:
{
  "title": "short 3-6 word audit title",
  "verdict": "DISQUALIFICATION TRAP" | "AT RISK" | "SAFE TO SUBMIT",
  "complianceScore": number (0 to 100),
  "executiveSummary": "1-2 sentence concise summary",
  "biggestThreat": "1 sentence naming the single highest-risk issue",
  "checks": [
    {
      "id": "chk-1",
      "category": "short label",
      "extractedRule": "exact requirement from official rules",
      "currentReality": "matched fact or gap from current status",
      "status": "VIOLATED" | "MISSING / UNVERIFIED" | "PASSED",
      "severity": "HIGH" | "MEDIUM" | "LOW",
      "whyItTraps": "concise explanation of how this causes silent rejection",
      "borderline": boolean,
      "expectedHighlight": "optional short target",
      "violatedValue": "optional short mismatched value"
    }
  ],
  "checklist": [
    {
      "id": "task-1",
      "title": "short imperative fix title",
      "actionStep": "concrete step to resolve the trap",
      "severity": "HIGH" | "MEDIUM" | "LOW",
      "completed": false,
      "relatedCheckId": "chk-1"
    }
  ]
}

Rules:
- Use "DISQUALIFICATION TRAP" if ANY check is "VIOLATED".
- Use "AT RISK" if zero checks are "VIOLATED" but >= 1 check is "MISSING / UNVERIFIED" or borderline.
- Use "SAFE TO SUBMIT" only if ALL checks are "PASSED" with no borderline risk.
- Mark insufficient data as "MISSING / UNVERIFIED" rather than guessing.
- Order checklist from HIGH -> MEDIUM -> LOW severity.`;
}

function normalizeVerdict(val: unknown): Verdict {
  if (val === "DISQUALIFICATION TRAP" || val === "AT RISK" || val === "SAFE TO SUBMIT") {
    return val;
  }
  return "AT RISK";
}

function normalizeStatus(val: unknown): CheckStatus {
  if (val === "VIOLATED" || val === "MISSING / UNVERIFIED" || val === "PASSED") {
    return val;
  }
  return "MISSING / UNVERIFIED";
}

function normalizeSeverity(val: unknown): Severity {
  if (val === "HIGH" || val === "MEDIUM" || val === "LOW") {
    return val;
  }
  return "MEDIUM";
}

function sanitizeLLMResult(
  raw: Record<string, unknown>,
  officialRules: string,
  currentStatus: string,
  engine: AIProvider,
  customTitle?: string
): AuditResult {
  const rawChecks = Array.isArray(raw.checks) ? raw.checks : [];
  const checks: RuleCheckItem[] = rawChecks.map((item, idx) => {
    const obj = (item ?? {}) as Record<string, unknown>;
    return {
      id: typeof obj.id === "string" && obj.id ? obj.id : `chk-${idx + 1}`,
      category: typeof obj.category === "string" && obj.category ? obj.category : "Rule Check",
      extractedRule:
        typeof obj.extractedRule === "string" ? obj.extractedRule : "Requirement extracted from notice",
      currentReality:
        typeof obj.currentReality === "string" ? obj.currentReality : "Not confirmed in current status",
      status: normalizeStatus(obj.status),
      severity: normalizeSeverity(obj.severity),
      whyItTraps:
        typeof obj.whyItTraps === "string"
          ? obj.whyItTraps
          : "Unmet mandatory rules trigger automatic administrative rejection.",
      borderline: Boolean(obj.borderline),
      expectedHighlight:
        typeof obj.expectedHighlight === "string" ? obj.expectedHighlight : undefined,
      violatedValue:
        typeof obj.violatedValue === "string" ? obj.violatedValue : undefined,
    };
  });

  if (checks.length === 0) {
    return runDeterministicAudit(officialRules, currentStatus, customTitle);
  }

  const rawChecklist = Array.isArray(raw.checklist) ? raw.checklist : [];
  const checklist: ChecklistTask[] = rawChecklist.map((item, idx) => {
    const obj = (item ?? {}) as Record<string, unknown>;
    return {
      id: typeof obj.id === "string" && obj.id ? obj.id : `task-${idx + 1}`,
      title: typeof obj.title === "string" && obj.title ? obj.title : "Resolve flagged requirement",
      actionStep:
        typeof obj.actionStep === "string" ? obj.actionStep : "Verify and resolve before submission.",
      severity: normalizeSeverity(obj.severity),
      completed: false,
      relatedCheckId: typeof obj.relatedCheckId === "string" ? obj.relatedCheckId : undefined,
    };
  });

  const scoreRaw = Number(raw.complianceScore);
  const complianceScore = Number.isFinite(scoreRaw)
    ? Math.max(0, Math.min(100, Math.round(scoreRaw)))
    : 50;

  return {
    id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title:
      customTitle ||
      (typeof raw.title === "string" && raw.title.trim() ? raw.title.trim() : "AI Compliance Audit"),
    timestamp: new Date().toISOString(),
    officialRules,
    currentStatus,
    verdict: normalizeVerdict(raw.verdict),
    complianceScore,
    executiveSummary:
      typeof raw.executiveSummary === "string" && raw.executiveSummary
        ? raw.executiveSummary
        : "Audit completed against submitted rules and current progress.",
    biggestThreat:
      typeof raw.biggestThreat === "string" && raw.biggestThreat
        ? raw.biggestThreat
        : "Review flagged violations and unverified items below.",
    engine,
    checks,
    checklist,
  };
}

async function callGemini(officialRules: string, currentStatus: string): Promise<Record<string, unknown>> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const model = process.env.GEMINI_MODEL?.trim() || "gemini-2.0-flash";
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [
        {
          role: "user",
          parts: [
            {
              text: `${buildSystemPrompt()}\n\nOFFICIAL_RULES:\n${officialRules}\n\nCURRENT_STATUS:\n${currentStatus}`,
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.1,
        responseMimeType: "application/json",
      },
    }),
  });

  if (!response.ok) throw new Error(`Gemini HTTP ${response.status}`);
  const data = (await response.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error("Empty Gemini response");
  return JSON.parse(text) as Record<string, unknown>;
}

async function callOpenAICompatible(
  endpoint: string,
  apiKey: string,
  model: string,
  officialRules: string,
  currentStatus: string
): Promise<Record<string, unknown>> {
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.1,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: buildSystemPrompt() },
        {
          role: "user",
          content: `OFFICIAL_RULES:\n${officialRules}\n\nCURRENT_STATUS:\n${currentStatus}`,
        },
      ],
    }),
  });

  if (!response.ok) throw new Error(`Provider HTTP ${response.status}`);
  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const text = data.choices?.[0]?.message?.content;
  if (!text) throw new Error("Empty provider response");
  return JSON.parse(text) as Record<string, unknown>;
}

export async function runServerAudit(params: {
  officialRules: string;
  currentStatus: string;
  title?: string;
  forceDeterministic?: boolean;
}): Promise<AuditResult> {
  const { officialRules, currentStatus, title, forceDeterministic } = params;
  const provider = getConfiguredProvider();

  if (forceDeterministic || !provider) {
    return runDeterministicAudit(officialRules, currentStatus, title);
  }

  try {
    let rawJson: Record<string, unknown>;
    if (provider === "gemini") {
      rawJson = await callGemini(officialRules, currentStatus);
    } else if (provider === "openai") {
      rawJson = await callOpenAICompatible(
        "https://api.openai.com/v1/chat/completions",
        process.env.OPENAI_API_KEY!.trim(),
        process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini",
        officialRules,
        currentStatus
      );
    } else if (provider === "groq") {
      rawJson = await callOpenAICompatible(
        "https://api.groq.com/openai/v1/chat/completions",
        process.env.GROQ_API_KEY!.trim(),
        process.env.GROQ_MODEL?.trim() || "llama-3.3-70b-versatile",
        officialRules,
        currentStatus
      );
    } else {
      rawJson = await callOpenAICompatible(
        "https://openrouter.ai/api/v1/chat/completions",
        process.env.OPENROUTER_API_KEY!.trim(),
        process.env.OPENROUTER_MODEL?.trim() || "openai/gpt-4o-mini",
        officialRules,
        currentStatus
      );
    }

    return sanitizeLLMResult(rawJson, officialRules, currentStatus, provider, title);
  } catch (err) {
    const fallback = runDeterministicAudit(officialRules, currentStatus, title);
    fallback.fallbackNotice = `AI engine unavailable (${err instanceof Error ? err.message : "network error"}); seamlessly switched to Local Rule Engine.`;
    return fallback;
  }
}

export async function extractRulesFromImageDataUrl(
  imageDataUrl: string
): Promise<{
  extractedText: string | null;
  provider: AIProvider | null;
  visionAvailable: boolean;
  message?: string;
}> {
  const match = imageDataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!match) {
    return {
      extractedText: null,
      provider: null,
      visionAvailable: false,
      message: "Invalid image format.",
    };
  }
  const mimeType = match[1];
  const base64Data = match[2];

  if (process.env.GEMINI_API_KEY?.trim()) {
    try {
      const apiKey = process.env.GEMINI_API_KEY.trim();
      const model = process.env.GEMINI_MODEL?.trim() || "gemini-2.0-flash";
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [
              {
                role: "user",
                parts: [
                  {
                    text: "Transcribe all official rules, eligibility constraints, deadlines, and fine print visible in this campus notice image as clean plain text. Do not invent anything not visible.",
                  },
                  {
                    inlineData: { mimeType, data: base64Data },
                  },
                ],
              },
            ],
          }),
        }
      );
      if (res.ok) {
        const data = (await res.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ?? null;
        return { extractedText: text, provider: "gemini", visionAvailable: true };
      }
    } catch {
      // Fall through to honest offline fallback
    }
  }

  if (process.env.OPENAI_API_KEY?.trim()) {
    try {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.OPENAI_API_KEY.trim()}`,
        },
        body: JSON.stringify({
          model: process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini",
          messages: [
            {
              role: "user",
              content: [
                {
                  type: "text",
                  text: "Transcribe all official rules, eligibility constraints, deadlines, and fine print visible in this notice image as plain text.",
                },
                {
                  type: "image_url",
                  image_url: { url: imageDataUrl },
                },
              ],
            },
          ],
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const text = data.choices?.[0]?.message?.content?.trim() ?? null;
        return { extractedText: text, provider: "openai", visionAvailable: true };
      }
    } catch {
      // Fall through
    }
  }

  return {
    extractedText: null,
    provider: getConfiguredProvider(),
    visionAvailable: false,
    message:
      "No vision-capable AI key configured — review your uploaded image preview on the side and type or paste key rules below (or click Load Sample).",
  };
}
